import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { requireModApi, errorResponse } from "@/lib/api-auth";
import { logModAction } from "@/lib/mod-logs";
import { NormalizedEvent } from "@/types/event";

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } },
) {
  const auth = await requireModApi();
  if ("response" in auth) return auth.response;
  const { user } = auth;

  const body = await req.json().catch(() => ({}));
  const reason =
    typeof body?.reason === "string" && body.reason.trim()
      ? body.reason.trim()
      : undefined;

  const db = await connectToDatabase();
  const collection = db.collection<NormalizedEvent>("municipal_events");
  const event = await collection.findOne({ _id: params.id });
  if (!event) {
    return errorResponse("NOT_FOUND", "Event not found.", 404);
  }

  await collection.updateOne(
    { _id: params.id },
    {
      $set: {
        blacklist: {
          blacklistedAt: new Date(),
          blacklistedBy: user.id,
          reason,
        },
      },
    },
  );

  await logModAction(db, {
    actorId: user.id,
    action: "blacklist",
    eventId: event._id,
    eventTitle: event.title,
    reason,
  });

  return NextResponse.json({ ok: true });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string } },
) {
  const auth = await requireModApi();
  if ("response" in auth) return auth.response;
  const { user } = auth;

  const db = await connectToDatabase();
  const collection = db.collection<NormalizedEvent>("municipal_events");
  const event = await collection.findOne({ _id: params.id });
  if (!event) {
    return errorResponse("NOT_FOUND", "Event not found.", 404);
  }

  await collection.updateOne(
    { _id: params.id },
    { $set: { blacklist: null } },
  );

  await logModAction(db, {
    actorId: user.id,
    action: "unblacklist",
    eventId: event._id,
    eventTitle: event.title,
    reason: event.blacklist?.reason,
  });

  return NextResponse.json({ ok: true });
}
