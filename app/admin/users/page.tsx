import Image from "next/image";
import { connectToDatabase } from "@/lib/mongodb";
import { AppUser } from "@/types/user";
import { RoleToggle } from "@/components/admin/role-toggle";
import { Badge } from "@/components/ui/badge";
import { FaUserCircle } from "react-icons/fa";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  const db = await connectToDatabase();
  const users = await db
    .collection<AppUser>("users")
    .find()
    .sort({ createdAt: 1 })
    .toArray();

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Users</h1>
        <p className="text-muted-foreground">
          Promote or demote moderators. The admin is set by ADMIN_EMAIL.
        </p>
      </div>

      {users.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border p-8 text-center text-muted-foreground">
          No users have signed in yet.
        </div>
      ) : (
        <ul className="space-y-2">
          {users.map((user) => (
            <li
              key={user._id.toString()}
              className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-card p-4"
            >
              {user.avatar ? (
                <Image
                  src={user.avatar}
                  alt={`${user.name} avatar`}
                  width={40}
                  height={40}
                  className="h-10 w-10 rounded-full object-cover"
                />
              ) : (
                <FaUserCircle
                  className="h-10 w-10 text-muted-foreground"
                  aria-hidden="true"
                />
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{user.name || "Unnamed"}</p>
                <p className="truncate text-sm text-muted-foreground">
                  {user.email}
                </p>
              </div>
              <Badge variant="secondary" className="capitalize">
                {user.role}
              </Badge>
              <RoleToggle
                userId={user._id.toString()}
                role={user.role}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
