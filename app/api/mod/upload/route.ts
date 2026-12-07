import { NextRequest, NextResponse } from "next/server";
import { requireModApi, errorResponse } from "@/lib/api-auth";
import {
  uploadEvent,
  UploadError,
  uploadErrorStatus,
} from "@/services/moderation/upload";

export async function POST(req: NextRequest) {
  const auth = await requireModApi();
  if ("response" in auth) return auth.response;
  const { user } = auth;

  const body = await req.json().catch(() => ({}));
  const url = typeof body?.url === "string" ? body.url : "";
  if (!url.trim()) {
    return errorResponse("INVALID_URL", "Paste an event URL.", 400);
  }

  try {
    const event = await uploadEvent(url, user.id);
    return NextResponse.json({ event });
  } catch (err) {
    if (err instanceof UploadError) {
      return errorResponse(
        err.code,
        err.message,
        uploadErrorStatus(err.code),
      );
    }
    console.error("Upload failed:", err);
    return errorResponse(
      "FETCH_FAILED",
      "Could not upload the event.",
      502,
    );
  }
}
