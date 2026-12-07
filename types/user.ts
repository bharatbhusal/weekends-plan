import { ObjectId } from "mongodb";

export type UserRole = "user" | "moderator" | "admin";

export interface AppUser {
  _id: ObjectId;
  name: string;
  email: string;
  avatar?: string;
  role: UserRole;
  createdAt: Date;
  updatedAt: Date;
}

export interface SessionUser {
  id: string;
  name?: string | null;
  email?: string | null;
  image?: string | null;
  role: UserRole;
}

export function isModerator(role: UserRole | undefined): boolean {
  return role === "moderator" || role === "admin";
}
