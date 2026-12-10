import { Ingester } from "../base";
import { NormalizedEvent } from "@/types/event";
import { makeEventId } from "@/lib/hash";
import {
	API_BASE,
	LIST_PATH,
	DETAIL_PATH,
	EVENT_FIELDS,
	LOOKAHEAD_DAYS,
	LOOKBACK_DAYS,
	MAX_PAGES,
	TIMEOUT_MS,
	INDIA_COUNTRY_CODE,
	SOURCE_NAME,
	ID_PREFIX,
	DEFAULT_CATEGORY,
	VIRTUAL_EVENT_TYPES,
} from "./uipath.constants";

interface RawChapter {
	id: number;
	title: string;
	city?: string;
	country?: string;
	timezone?: string;
}

interface RawUipathEvent {
	id: number;
	title: string;
	description?: string;
	start_date: string;
	end_date?: string;
	url: string;
	event_type_title?: string;
	chapter?: RawChapter;
}

interface RawListResponse {
	links?: { next?: string | null };
	results?: RawUipathEvent[];
}

interface RawEventDetail {
	id: number;
	title: string;
	description?: string;
	description_short?: string;
	start_date: string;
	start_date_iso?: string;
	end_date?: string;
	end_date_iso?: string;
	url: string;
	slug?: string;
	status?: string;
	event_type_title?: string;
	is_virtual_event?: boolean;
	chapter_title?: string;
	event_banner?: string;
	banner?: string;
	picture?: string;
	venue_name?: string;
	venue_address?: string;
	venue_city?: string;
	tags?: string[];
}

const NEXT_DATA_RE =
	/<script id="__NEXT_DATA__" type="application\/json">([\s\S]*?)<\/script>/;

function dateWindow(): { start: string; end: string } {
	const now = new Date();
	const start = new Date(now);
	start.setDate(start.getDate() - LOOKBACK_DAYS);
	const end = new Date(now);
	end.setDate(end.getDate() + LOOKAHEAD_DAYS);
	const toDate = (d: Date) => d.toISOString().slice(0, 10);
	return { start: toDate(start), end: toDate(end) };
}

function eventTypeOf(
	eventTypeTitle?: string,
): "online" | "in-person" | undefined {
	if (!eventTypeTitle) return undefined;
	if (VIRTUAL_EVENT_TYPES.includes(eventTypeTitle)) return "online";
	if (eventTypeTitle === "Local Meetup") return "in-person";
	return undefined;
}

function hasEnded(raw: RawUipathEvent, now: Date): boolean {
	const end = raw.end_date ? new Date(raw.end_date) : new Date(raw.start_date);
	return end < now;
}

function buildTags(
	...values: Array<string | undefined>
): string[] | undefined {
	const tags = values.filter((v): v is string => !!v);
	return tags.length > 0 ? Array.from(new Set(tags)) : undefined;
}

export class UipathClient implements Ingester {
	readonly id = "uipath";

	async fetch(): Promise<NormalizedEvent[]> {
		const { start, end } = dateWindow();
		const params = new URLSearchParams({
			fields: EVENT_FIELDS,
			status: "Published",
			start_date: start,
			end_date: end,
		});

		let nextUrl: string | null =
			`${API_BASE}${LIST_PATH}?${params.toString()}`;
		const now = new Date();
		const events: NormalizedEvent[] = [];
		let pages = 0;

		while (nextUrl && pages < MAX_PAGES) {
			const res: Response = await fetch(nextUrl, {
				signal: AbortSignal.timeout(TIMEOUT_MS),
			});
			if (!res.ok)
				throw new Error(
					`UiPath community API returned ${res.status}`,
				);

			const body = (await res.json()) as RawListResponse;
			for (const raw of body.results || []) {
				if (!raw.title || !raw.url || !raw.chapter) continue;
				if (raw.chapter.country !== INDIA_COUNTRY_CODE)
					continue;
				if (hasEnded(raw, now)) continue;
				events.push(this.normalize(raw));
			}

			nextUrl = body.links?.next || null;
			pages += 1;
		}

		console.log(
			`  -> ${events.length} India events across ${pages} page(s)`,
		);
		return events;
	}

	async fetchOne(rawUrl: string): Promise<NormalizedEvent> {
		const url = new URL(rawUrl.trim());
		const host = url.hostname.toLowerCase().replace(/^www\./, "");
		if (host !== "community.uipath.com") {
			throw new Error("Not a UiPath community event URL");
		}

		const slug = await this.resolveSlug(url);
		const res = await fetch(`${API_BASE}${DETAIL_PATH(slug)}`, {
			signal: AbortSignal.timeout(TIMEOUT_MS),
		});
		if (!res.ok)
			throw new Error(
				`UiPath event not found (HTTP ${res.status})`,
			);

		const raw = (await res.json()) as RawEventDetail;
		if (!raw?.id || !raw?.title) {
			throw new Error("UiPath event not found");
		}
		if (raw.status && raw.status !== "Published") {
			throw new Error(`UiPath event is not published (${raw.status})`);
		}
		return this.normalizeDetail(raw);
	}

	private async resolveSlug(url: URL): Promise<string> {
		const match = url.pathname.match(/\/events\/details\/([^/]+)/);
		if (match) return decodeURIComponent(match[1]);

		// Short links (/e/<code>/) carry no slug; read it from the page.
		const res = await fetch(url.toString(), {
			signal: AbortSignal.timeout(TIMEOUT_MS),
		});
		if (!res.ok)
			throw new Error(`UiPath event page returned ${res.status}`);
		const html = await res.text();
		const nextData = html.match(NEXT_DATA_RE);
		if (!nextData) throw new Error("UiPath event not found on page");
		const parsed = JSON.parse(nextData[1]);
		const slug = parsed?.props?.pageProps?.eventData?.slug;
		if (!slug) throw new Error("UiPath event not found on page");
		return slug;
	}

	private normalize(raw: RawUipathEvent): NormalizedEvent {
		return {
			_id: makeEventId(ID_PREFIX, String(raw.id)),
			title: raw.title,
			description: raw.description || "",
			startDateTime: new Date(raw.start_date),
			endDateTime: raw.end_date ? new Date(raw.end_date) : undefined,
			location: {
				name: raw.chapter?.title || "",
				city: raw.chapter?.city || undefined,
			},
			eventType: eventTypeOf(raw.event_type_title),
			sourceName: SOURCE_NAME,
			originalUrl: raw.url,
			category: DEFAULT_CATEGORY,
			tags: buildTags(raw.chapter?.title, raw.event_type_title),
			updatedAt: new Date(),
		};
	}

	private normalizeDetail(raw: RawEventDetail): NormalizedEvent {
		const start = raw.start_date_iso || raw.start_date;
		const end = raw.end_date_iso || raw.end_date;
		const tags = buildTags(
			...(raw.tags || []),
			raw.chapter_title,
		);

		return {
			_id: makeEventId(ID_PREFIX, String(raw.id)),
			title: raw.title,
			description:
				raw.description || raw.description_short || "",
			startDateTime: new Date(start),
			endDateTime: end ? new Date(end) : undefined,
			location: {
				name: raw.venue_name || raw.chapter_title || "",
				address: raw.venue_address || undefined,
				city: raw.venue_city || undefined,
			},
			eventType: raw.is_virtual_event ? "online" : "in-person",
			sourceName: SOURCE_NAME,
			originalUrl: raw.url,
			imageUrl:
				raw.event_banner || raw.banner || raw.picture || undefined,
			category: DEFAULT_CATEGORY,
			tags,
			updatedAt: new Date(),
		};
	}
}
