export type UploadSourceId =
  | "luma"
  | "meetup"
  | "eventbrite"
  | "goavo"
  | "konfhub"
  | "uipath";

export const UPLOAD_SOURCE_IDS: UploadSourceId[] = [
  "luma",
  "meetup",
  "eventbrite",
  "goavo",
  "konfhub",
  "uipath",
];

/**
 * Identify the source of an event URL without instantiating any client.
 * Returns null when the URL is not a supported event page.
 */
export function resolveSourceFromUrl(rawUrl: string): UploadSourceId | null {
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
  if (host === "community.uipath.com") return "uipath";
  return null;
}
