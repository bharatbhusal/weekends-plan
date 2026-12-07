import { Db, ObjectId } from "mongodb";
import { ModAction, ModLog } from "@/types/moderation";

interface LogModActionInput {
  actorId: string;
  action: ModAction;
  eventId?: string;
  eventTitle?: string;
  reason?: string;
}

export async function logModAction(
  db: Db,
  input: LogModActionInput,
): Promise<void> {
  const log: ModLog = {
    _id: new ObjectId(),
    createdAt: new Date(),
    ...input,
  };
  await db.collection<ModLog>("mod_logs").insertOne(log);
}
