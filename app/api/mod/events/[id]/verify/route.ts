import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { requireModApi, errorResponse } from "@/lib/api-auth";
import { logModAction } from "@/lib/mod-logs";
import { NormalizedEvent } from "@/types/event";

export async function POST(
  _req: NextRequest,
  { params }: { params: { id: string } },
) {
  return setVerified(params.id, true);
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string } },
) {
  return setVerified(params.id, false);
}

async function setVerified(id: string, verified: boolean) {
  const auth = await requireModApi();
  if ("response" in auth) return auth.response;
  const { user } = auth;

  const db = await connectToDatabase();
  const collection = db.collection<NormalizedEvent>("municipal_events");
  const event = await collection.findOne({ _id: id });
  if (!event) {
    return errorResponse("NOT_FOUND", "Event not found.", 404);
  }

  await collection.updateOne({ _id: id }, { $set: { verified } });

  await logModAction(db, {
    actorId: user.id,
    action: verified ? "verify" : "unverify",
    eventId: event._id,
    eventTitle: event.title,
  });

  return NextResponse.json({ ok: true, verified });
}
