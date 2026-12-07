import { getEvents } from "@/lib/events";
import { HomePageClient } from "./home-page-client";
import { generalizeCity } from "@/lib/city-aliases";
import { auth } from "@/auth";

export const dynamic = "force-dynamic";

export default async function Page() {
	const events = await getEvents("municipal_events");
	const session = await auth();

	const sources = Array.from(
		new Set(events.map((e) => e.sourceName)),
	);
	const cities = Array.from(
		new Set(
			events
				.map((e) => generalizeCity(e.location.city))
				.filter((c): c is string => !!c),
		),
	);

	return (
		<HomePageClient
			initialEvents={events}
			initialSources={sources}
			initialCities={cities}
			title="Weekends Plan"
			user={
				session?.user
					? {
							name: session.user.name,
							avatar: session.user.image,
							role: session.user.role,
						}
					: null
			}
		/>
	);
}
