import Link from "next/link";
import Image from "next/image";
import { auth, signIn, signOut } from "@/auth";
import { isModerator } from "@/types/user";
import { CANONICAL_CITIES } from "@/lib/city-aliases";
import { PreferencesForm } from "@/components/preferences-form";
import { ThemeToggle } from "@/components/theme-toggle";
import { AuthAction } from "@/components/profile/auth-action";
import { Badge } from "@/components/ui/badge";
import { FaArrowLeft, FaUserCircle } from "react-icons/fa";

async function signInWithGoogle() {
  "use server";
  await signIn("google", { redirectTo: "/profile" });
}

async function signOutAction() {
  "use server";
  await signOut({ redirectTo: "/" });
}

const MOD_LINKS = [
  {
    href: "/mod/blacklisted",
    label: "Blacklisted events",
    description: "Review and unblacklist events.",
  },
  {
    href: "/mod/verified",
    label: "Verified events",
    description: "Events you have confirmed.",
  },
  {
    href: "/mod/logs",
    label: "Moderation logs",
    description: "Actions by you and your fellow moderators.",
  },
];

export default async function ProfilePage() {
  const session = await auth();
  const user = session?.user;
  const mod = isModerator(user?.role);

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="mx-auto flex h-16 max-w-3xl items-center gap-3 px-4 sm:px-6">
          <Link
            href="/"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            aria-label="Back to events"
          >
            <FaArrowLeft className="h-4 w-4" aria-hidden="true" />
          </Link>
          <h1 className="text-xl font-bold tracking-tight">Profile</h1>
          <div className="ml-auto">
            <AuthAction
              signedIn={!!user}
              signInAction={signInWithGoogle}
              signOutAction={signOutAction}
            />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl space-y-8 px-4 py-8 sm:px-6">
        {user && (
          <section className="rounded-lg border border-border bg-card p-4 shadow-sm sm:p-6">
            <div className="flex flex-wrap items-center gap-4">
              {user.image ? (
                <Image
                  src={user.image}
                  alt={`${user.name ?? "User"} avatar`}
                  width={56}
                  height={56}
                  className="h-14 w-14 rounded-full object-cover"
                />
              ) : (
                <FaUserCircle className="h-14 w-14 text-muted-foreground" aria-hidden="true" />
              )}
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="truncate text-lg font-semibold">{user.name}</p>
                  <Badge variant="secondary" className="capitalize">
                    {user.role}
                  </Badge>
                </div>
                <p className="truncate text-sm text-muted-foreground">{user.email}</p>
              </div>
            </div>
          </section>
        )}

        {mod && (
          <section className="space-y-3">
            <h2 className="text-lg font-semibold">Moderation</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {MOD_LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="rounded-lg border border-border bg-card p-4 transition-colors hover:border-primary/50 hover:bg-accent"
                >
                  <p className="font-medium">{link.label}</p>
                  <p className="text-sm text-muted-foreground">{link.description}</p>
                </Link>
              ))}
              {user?.role === "admin" && (
                <Link
                  href="/admin/users"
                  className="rounded-lg border border-border bg-card p-4 transition-colors hover:border-primary/50 hover:bg-accent"
                >
                  <p className="font-medium">Admin · Users</p>
                  <p className="text-sm text-muted-foreground">Promote or demote moderators.</p>
                </Link>
              )}
            </div>
          </section>
        )}

        <section className="space-y-4 rounded-lg border border-border bg-card p-4 shadow-sm sm:p-6">
          <div>
            <h2 className="text-lg font-semibold">Preferences</h2>
            <p className="text-sm text-muted-foreground">
              Saved in this browser and used as the default filters on the home page.
            </p>
          </div>
          <PreferencesForm cities={CANONICAL_CITIES} />
        </section>
      </main>
    </div>
  );
}
