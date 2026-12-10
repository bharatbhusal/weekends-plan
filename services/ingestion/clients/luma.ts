import { Ingester } from "../base";
import { NormalizedEvent } from "@/types/event";
import { makeEventId } from "@/lib/hash";
import { cleanLocation } from "../location-cleaner";
import {
	SLUGS,
	BASE_URL,
	EVENT_URL_BASE,
	PAGE_LIMIT,
	MAX_TOTAL_EVENTS,
	HEADERS,
	SOURCE_NAME,
	ID_PREFIX,
	DEFAULT_CATEGORY,
	DEFAULT_LOCATION,
	DESCRIPTION_CONCURRENCY,
	PAGE_TIMEOUT_MS,
} from "./luma.constants";

interface RawGeoInfo {
	city?: string;
	region?: string;
	country?: string;
	short_address?: string;
	full_address?: string;
}

interface RawEvent {
	api_id: string;
	name: string;
	cover_url?: string;
	start_at: string;
	end_at?: string;
	timezone: string;
	url: string;
	location_type?: string;
	geo_address_info?: RawGeoInfo;
	geo_address_visibility?: string;
	coordinate?: { latitude: number; longitude: number };
}

interface RawEntry {
	api_id: string;
	event: RawEvent;
	start_at: string;
}

interface RawResponse {
	entries: RawEntry[];
	has_more: boolean;
	next_cursor?: string;
}

export class LumaClient implements Ingester {
	readonly id = "luma";

	async fetch(): Promise<NormalizedEvent[]> {
		const allEvents: NormalizedEvent[] = [];
		const seenIds = new Set<string>();

		// Stage 1: global discover (no slug) — catches events not tied to any slug
		try {
			const globalEvents = await this.fetchPaginated({});
			for (const e of globalEvents) {
				if (!seenIds.has(e._id)) {
					seenIds.add(e._id);
					allEvents.push(e);
				}
			}
			console.log(
				`  -> ${globalEvents.length} events from global discover`,
			);
		} catch (err) {
			console.warn(
				`Luma global discover failed (non-fatal): ${err}`,
			);
		}

		// Stage 2: by slug (cities + categories) in parallel
		const slugResults = await Promise.allSettled(
			SLUGS.map((slug) => this.fetchPaginated({ slug })),
		);
		for (let i = 0; i < slugResults.length; i++) {
			const result = slugResults[i];
			if (result.status === "fulfilled") {
				for (const e of result.value) {
					if (!seenIds.has(e._id)) {
						seenIds.add(e._id);
						allEvents.push(e);
					}
				}
			} else {
				console.warn(
					`Luma slug "${SLUGS[i]}" failed: ${result.reason}`,
				);
			}
		}

		await this.fillDescriptions(allEvents);
		return allEvents;
	}

	async fetchOne(rawUrl: string): Promise<NormalizedEvent> {
		const slug = new URL(rawUrl).pathname.replace(/^\/+|\/+$/g, "");
		if (!slug) {
			throw new Error("Luma event URL is missing a slug");
		}

		const apiHosts = ["https://api.lu.ma", "https://api.luma.com"];
		let apiId: string | undefined;
		for (const host of apiHosts) {
			try {
				const lookupUrl = new URL(`${host}/url`);
				lookupUrl.searchParams.set("url", slug);
				const lookupRes = await fetch(lookupUrl.toString(), {
					headers: HEADERS,
				});
				if (!lookupRes.ok) continue;
				const lookup = await lookupRes.json();
				apiId =
					lookup?.api_id ??
					lookup?.event?.api_id ??
					lookup?.data?.api_id;
				if (apiId) break;
			} catch {
				// try the next host
			}
		}
		if (!apiId) {
			throw new Error("Could not resolve Luma event from URL");
		}

		const res = await fetch(
			`https://api.lu.ma/event/get?event_api_id=${encodeURIComponent(apiId)}`,
			{ headers: HEADERS },
		);
		if (!res.ok) {
			throw new Error(`Luma event API returned ${res.status}`);
		}
		const body = await res.json();
		const event = body?.event ?? body?.data?.event ?? body?.data;
		if (!event?.name) {
			throw new Error("Luma event not found");
		}
		const normalized = this.normalize({
			api_id: apiId,
			event: { ...event, api_id: apiId },
			start_at: event.start_at,
		});
		if (!normalized) {
			throw new Error("Luma event could not be normalized");
		}
		await this.fillDescription(normalized, rawUrl);
		return normalized;
	}

	private async fetchPaginated(params: {
		slug?: string;
	}): Promise<NormalizedEvent[]> {
		const allEvents: NormalizedEvent[] = [];
		let cursor: string | undefined;

		while (allEvents.length < MAX_TOTAL_EVENTS) {
			const url = new URL(BASE_URL);
			url.searchParams.set(
				"pagination_limit",
				String(PAGE_LIMIT),
			);
			if (params.slug)
				url.searchParams.set("slug", params.slug);
			if (cursor)
				url.searchParams.set("pagination_cursor", cursor);

			const res = await fetch(url.toString(), {
				headers: HEADERS,
			});

			if (!res.ok) {
				const body = await res.text().catch(() => "");
				throw new Error(
					`Luma API returned ${res.status}${params.slug ? ` for "${params.slug}"` : ""}: ${body.slice(0, 100)}`,
				);
			}

			const data: RawResponse = await res.json();

			for (const entry of data.entries || []) {
				const normalized = this.normalize(entry);
				if (normalized) allEvents.push(normalized);
			}

			if (!data.has_more || !data.next_cursor) break;
			cursor = data.next_cursor;
		}

		return allEvents;
	}

	private async fillDescriptions(
		events: NormalizedEvent[],
	): Promise<void> {
		await mapWithConcurrency(
			events,
			DESCRIPTION_CONCURRENCY,
			(event) => this.fillDescription(event, event.originalUrl),
		);
	}

	/**
	 * The Luma API omits the event description; it only exists on the public
	 * event page (embedded data or the og:description meta). Best effort.
	 */
	private async fillDescription(
		event: NormalizedEvent,
		pageUrl: string,
	): Promise<void> {
		if (event.description || !pageUrl) return;
		try {
			const res = await fetch(pageUrl, {
				headers: { "User-Agent": HEADERS["User-Agent"] },
				signal: AbortSignal.timeout(PAGE_TIMEOUT_MS),
			});
			if (!res.ok) return;
			event.description = parseLumaDescription(await res.text());
		} catch {
			// Best effort: keep the event even if its page can't be read.
		}
	}

	private normalize(
		entry: RawEntry,
	): NormalizedEvent | null {
		const ev = entry.event;
		if (!ev.name || !ev.api_id) return null;

		const deterministicId = makeEventId(ID_PREFIX, ev.api_id);

		const imageUrl = ev.cover_url?.startsWith("http")
			? ev.cover_url
			: undefined;

		const isOnline =
			ev.location_type === "online" ||
			(!ev.geo_address_info?.city &&
				!ev.geo_address_info?.region &&
				!ev.coordinate);

		const cityName =
			ev.geo_address_info?.city ||
			ev.geo_address_info?.region ||
			"";

		const rawShort = ev.geo_address_info?.short_address || "";
		const rawFull = ev.geo_address_info?.full_address || "";
		const rawName = rawShort
			? `${rawShort}${cityName && !rawShort.toLowerCase().includes(cityName.toLowerCase()) ? `, ${cityName}` : ""}`
			: rawFull || cityName || DEFAULT_LOCATION;
		const hasCoords = !!ev.coordinate;

		const cleaned = cleanLocation(
			rawName,
			rawFull,
			hasCoords,
		);

		return {
			_id: deterministicId,
			title: ev.name,
			description: "",
			startDateTime: new Date(ev.start_at),
			endDateTime: ev.end_at ? new Date(ev.end_at) : undefined,
			location: {
				name: cleaned.name,
				address: cleaned.address,
				city: cityName || undefined,
				coordinates: ev.coordinate
					? {
							lat: ev.coordinate.latitude,
							lng: ev.coordinate.longitude,
						}
					: undefined,
			},
			eventType: isOnline ? "online" : undefined,
			sourceName: SOURCE_NAME,
			originalUrl: ev.url
				? `${EVENT_URL_BASE}/${ev.url}`
				: EVENT_URL_BASE,
			imageUrl,
			category: DEFAULT_CATEGORY,
			updatedAt: new Date(),
		};
	}
}

async function mapWithConcurrency<T>(
	items: T[],
	limit: number,
	fn: (item: T) => Promise<void>,
): Promise<void> {
	let index = 0;
	const workers = Array.from(
		{ length: Math.min(limit, items.length) },
		async () => {
			while (index < items.length) {
				const current = index++;
				await fn(items[current]);
			}
		},
	);
	await Promise.all(workers);
}

interface MirrorNode {
	type?: string;
	text?: string;
	content?: MirrorNode[];
}

interface LumaPageData {
	props?: {
		pageProps?: {
			initialData?: {
				data?: { description_mirror?: MirrorNode };
			};
		};
	};
}

const NEXT_DATA_RE =
	/<script id="__NEXT_DATA__" type="application\/json">([\s\S]*?)<\/script>/;
const META_TAG_RE = /<meta\b[^>]*>/gi;

function attr(tag: string, name: string): string | undefined {
	const match = tag.match(
		new RegExp(`${name}\\s*=\\s*["']([^"']*)["']`, "i"),
	);
	return match?.[1];
}

function decodeEntities(value: string): string {
	return value
		.replace(/&#x([0-9a-f]+);/gi, (_, hex) =>
			String.fromCodePoint(parseInt(hex, 16)),
		)
		.replace(/&#(\d+);/g, (_, dec) =>
			String.fromCodePoint(parseInt(dec, 10)),
		)
		.replace(/&quot;/g, '"')
		.replace(/&apos;|&#39;/g, "'")
		.replace(/&lt;/g, "<")
		.replace(/&gt;/g, ">")
		.replace(/&nbsp;/g, " ")
		.replace(/&amp;/g, "&");
}

function metaDescription(html: string): string {
	for (const tag of html.match(META_TAG_RE) || []) {
		const key = attr(tag, "property") || attr(tag, "name");
		if (key?.toLowerCase() !== "og:description") continue;
		const content = attr(tag, "content");
		if (content) return decodeEntities(content).trim();
	}
	return "";
}

/** Flatten Luma's ProseMirror-style description document into plain text. */
function mirrorToText(node: MirrorNode): string {
	if (node.type === "text") return node.text ?? "";
	const children = (node.content || []).map(mirrorToText).join("");
	switch (node.type) {
		case "paragraph":
		case "heading":
		case "blockquote":
		case "code_block":
			return `${children}\n\n`;
		case "list_item":
			return `- ${children.trim()}\n`;
		case "hard_break":
			return "\n";
		default:
			return children;
	}
}

function parseLumaDescription(html: string): string {
	const match = html.match(NEXT_DATA_RE);
	if (match) {
		try {
			const data = JSON.parse(match[1]) as LumaPageData;
			const mirror =
				data?.props?.pageProps?.initialData?.data?.description_mirror;
			const text = mirror ? mirrorToText(mirror).trim() : "";
			if (text) return text;
		} catch {
			// Fall through to the meta description.
		}
	}
	return metaDescription(html);
}
