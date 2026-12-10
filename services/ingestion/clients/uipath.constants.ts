export const API_BASE = "https://community.uipath.com";
export const LIST_PATH = "/api/event/";
export const DETAIL_PATH = (slug: string) =>
	`/api/event_slim/${encodeURIComponent(slug)}/`;

export const EVENT_FIELDS = [
	"id",
	"title",
	"description",
	"start_date",
	"end_date",
	"url",
	"event_type_title",
	"chapter",
].join(",");

/** How far ahead to ingest upcoming events. */
export const LOOKAHEAD_DAYS = 90;
/** How far back to look so multi-day events already running are kept. */
export const LOOKBACK_DAYS = 7;
export const MAX_PAGES = 5;
export const TIMEOUT_MS = 15000;

export const INDIA_COUNTRY_CODE = "IN";
export const SOURCE_NAME = "uipath";
export const ID_PREFIX = "uipath";
export const DEFAULT_CATEGORY = "Technology";
export const VIRTUAL_EVENT_TYPES = ["Virtual Meetup", "Global Event"];
