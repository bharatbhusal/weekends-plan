import Link from "next/link";
import { requireModerator } from "@/lib/authz";
import { ModNav } from "@/components/mod/mod-nav";
import { UserAvatar } from "@/components/user-avatar";
import { ThemeToggle } from "@/components/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { FaArrowLeft } from "react-icons/fa";

export default async function ModLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireModerator();

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="mx-auto flex h-16 max-w-5xl items-center gap-3 px-4 sm:px-6">
          <Link href="/" className="truncate font-bold tracking-tight">
            Weekends Plan
          </Link>
          <Badge variant="secondary" className="hidden md:inline-flex">
            {user.role === "admin" ? "Admin" : "Moderator"}
          </Badge>
          <div className="ml-auto flex items-center gap-2">
            <ModNav className="hidden md:flex" />
            <Link
              href="/profile"
              aria-label="Back to profile menu"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-accent hover:text-foreground md:hidden"
            >
              <FaArrowLeft className="h-4 w-4" aria-hidden="true" />
            </Link>
            <ThemeToggle />
            <UserAvatar name={user.name} avatar={user.image} />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
        {children}
      </main>
    </div>
  );
}
