import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { connectToDatabase } from "@/lib/mongodb";
import { requireAdminApi, errorResponse } from "@/lib/api-auth";
import { logModAction } from "@/lib/mod-logs";
import { AppUser } from "@/types/user";

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } },
) {
  const auth = await requireAdminApi();
  if ("response" in auth) return auth.response;
  const { user } = auth;

  const body = await req.json().catch(() => ({}));
  const role = body?.role;
  if (role !== "user" && role !== "moderator") {
    return errorResponse(
      "INVALID_ROLE",
      "Role must be 'user' or 'moderator'.",
      400,
    );
  }

  let objectId: ObjectId;
  try {
    objectId = new ObjectId(params.id);
  } catch {
    return errorResponse("NOT_FOUND", "User not found.", 404);
  }

  const db = await connectToDatabase();
  const users = db.collection<AppUser>("users");
  const target = await users.findOne({ _id: objectId });
  if (!target) {
    return errorResponse("NOT_FOUND", "User not found.", 404);
  }

  if (
    target.email.toLowerCase() === process.env.ADMIN_EMAIL?.toLowerCase()
  ) {
    return errorResponse(
      "ADMIN_IMMUTABLE",
      "The admin's role cannot be changed.",
      400,
    );
  }

  await users.updateOne(
    { _id: objectId },
    { $set: { role, updatedAt: new Date() } },
  );

  await logModAction(db, {
    actorId: user.id,
    action: role === "moderator" ? "promote" : "demote",
  });

  return NextResponse.json({ ok: true, role });
}
