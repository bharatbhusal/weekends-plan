"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { UserRole } from "@/types/user";

export function RoleToggle({
  userId,
  role,
}: {
  userId: string;
  role: UserRole;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (role === "admin") {
    return (
      <span className="text-xs text-muted-foreground">
        Admin role comes from the environment
      </span>
    );
  }

  const nextRole: UserRole = role === "moderator" ? "user" : "moderator";
  const promoting = nextRole === "moderator";

  async function confirm() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/users/${userId}/role`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: nextRole }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        setError(body?.error?.message ?? "Could not change the role.");
        return;
      }
      setOpen(false);
      router.refresh();
    } catch {
      setError("Network error.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Button
        size="sm"
        variant={role === "moderator" ? "outline" : "default"}
        onClick={() => {
          setError(null);
          setOpen(true);
        }}
      >
        {role === "moderator" ? "Demote to user" : "Make moderator"}
      </Button>

      <ConfirmDialog
        open={open}
        onOpenChange={(next) => {
          if (!next) {
            setOpen(false);
            setError(null);
          }
        }}
        title={
          promoting
            ? "Make this user a moderator?"
            : "Demote this moderator?"
        }
        description={
          promoting
            ? "They will be able to upload, verify and blacklist events."
            : "They will lose access to moderation pages and actions."
        }
        confirmLabel={promoting ? "Make moderator" : "Demote to user"}
        destructive={!promoting}
        busy={busy}
        error={error}
        onConfirm={confirm}
      />
    </>
  );
}
