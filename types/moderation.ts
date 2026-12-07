import { ObjectId } from "mongodb";

export type ModAction =
  | "upload"
  | "verify"
  | "unverify"
  | "blacklist"
  | "unblacklist"
  | "promote"
  | "demote";

export interface ModLog {
  _id: ObjectId;
  actorId: string;
  action: ModAction;
  eventId?: string;
  eventTitle?: string;
  reason?: string;
  createdAt: Date;
}
