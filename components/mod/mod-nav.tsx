"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/mod/blacklisted", label: "Blacklisted" },
  { href: "/mod/verified", label: "Verified" },
  { href: "/mod/logs", label: "Logs" },
];

export function ModNav({ className }: { className?: string }) {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Moderation"
      className={cn("flex items-center gap-1 overflow-x-auto", className)}
    >
      {LINKS.map((link) => {
        const active = pathname === link.href;
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "whitespace-nowrap rounded-md px-3 py-1.5 text-sm transition-colors",
              active
                ? "bg-primary/15 font-medium text-primary"
                : "text-muted-foreground hover:bg-accent hover:text-foreground",
            )}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
