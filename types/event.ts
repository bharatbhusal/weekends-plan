export interface NormalizedEvent {
	_id: string;
	title: string;
	description: string;
	startDateTime: Date;
	endDateTime?: Date;
	location: {
		name: string;
		address?: string;
		coordinates?: { lat: number; lng: number };
		city?: string;
	};
	sourceName: string;
	originalUrl: string;
	imageUrl?: string;
	category: string;
	tags?: string[];
	eventType?: "in-person" | "online";
	/** "ingestion" for scraped events, or the moderator's users._id for manual uploads. */
	reporter?: string;
	/** A moderator has reviewed the event and confirmed it is legitimate. */
	verified?: boolean;
	/** Null unless a moderator blacklisted the event. */
	blacklist?: EventBlacklist | null;
	updatedAt: Date;
}

export interface EventBlacklist {
	blacklistedAt: Date;
	blacklistedBy: string;
	reason?: string;
}

export type IngestType = "API" | "ICS" | "RSS" | "SCRAPE";

export interface SourceConfig {
	id: string;
	name: string;
	type: IngestType;
	enabled: boolean;
	/** Moderators can upload individual events from this source's URLs. */
	supportsUpload: boolean;
	color?: string;
}
