import { NormalizedEvent } from "@/types/event";

export interface Ingester {
	readonly id: string;
	fetch(): Promise<NormalizedEvent[]>;
	/** Fetch and normalize a single event from its public URL, when supported. */
	fetchOne?(url: string): Promise<NormalizedEvent>;
}
