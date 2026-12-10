/**
 * Identify the source of an event URL without instantiating any client.
 * Returns null when the URL is not a supported event page.
 *
 * Whether a source actually supports uploads is configured in
 * `config/sources.ts` (`supportsUpload`).
 */
export function resolveSourceFromUrl(rawUrl: string): string | null {
  let url: URL;
  try {
    url = new URL(rawUrl.trim());
  } catch {
    return null;
  }

  const host = url.hostname.toLowerCase().replace(/^www\./, "");
  if (host === "lu.ma" || host === "luma.com") return "luma";
  if (host === "meetup.com") return "meetup";
  if (host === "eventbrite.com" || host.endsWith(".eventbrite.com")) {
    return "eventbrite";
  }
  if (host === "goavo.ai") return "goavo";
  if (host === "konfhub.com") return "konfhub";
  if (host === "fossunited.org") return "foss";
  if (host === "community.uipath.com") return "uipath";
  return null;
}
