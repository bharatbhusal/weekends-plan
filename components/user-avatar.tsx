import Link from "next/link";
import Image from "next/image";
import { FaUserCircle } from "react-icons/fa";

interface UserAvatarProps {
  name?: string | null;
  avatar?: string | null;
}

export function UserAvatar({ name, avatar }: UserAvatarProps) {
  return (
    <Link
      href="/profile"
      aria-label="Open profile and preferences"
      className="inline-flex h-9 w-9 items-center justify-center rounded-full ring-offset-background transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
    >
      {avatar ? (
        <Image
          src={avatar}
          alt={name ? `${name}'s avatar` : "Profile avatar"}
          width={36}
          height={36}
          className="h-9 w-9 rounded-full object-cover"
        />
      ) : (
        <FaUserCircle className="h-9 w-9 text-muted-foreground" aria-hidden="true" />
      )}
    </Link>
  );
}
