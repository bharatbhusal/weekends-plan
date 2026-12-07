import { Db, ObjectId } from "mongodb";
import { AppUser } from "@/types/user";

/** Resolve user documents by their string ids, skipping malformed ids. */
export async function getUserMapByIds(
  db: Db,
  ids: string[],
): Promise<Map<string, AppUser>> {
  const map = new Map<string, AppUser>();
  const objectIds = ids
    .filter((id) => ObjectId.isValid(id))
    .map((id) => new ObjectId(id));
  if (objectIds.length === 0) return map;

  const users = await db
    .collection<AppUser>("users")
    .find({ _id: { $in: objectIds } })
    .toArray();

  for (const user of users) {
    map.set(user._id.toString(), user);
  }
  return map;
}
