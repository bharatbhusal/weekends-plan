import Image from "next/image";
import { ThemeToggle } from "@/components/theme-toggle";
import { UserAvatar } from "@/components/user-avatar";
import { UserRole } from "@/types/user";

interface HomeHeaderProps {
  title: string;
  user?: {
    name?: string | null;
    avatar?: string | null;
    role?: UserRole;
  } | null;
}

export function HomeHeader({ title, user }: HomeHeaderProps) {
  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <Image src="/icon.png" alt="" width={28} height={28} className="h-7 w-7" />
          <h1 className="text-xl font-bold tracking-tight">{title}</h1>
        </div>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <UserAvatar name={user?.name} avatar={user?.avatar} />
        </div>
      </div>
    </header>
  );
}
