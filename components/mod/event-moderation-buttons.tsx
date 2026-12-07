"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/confirm-dialog";

interface EventModerationButtonsProps {
  eventId: string;
  verified?: boolean;
  blacklisted?: boolean;
  allowVerify?: boolean;
  allowBlacklist?: boolean;
}

interface PendingAction {
  path: string;
  method: "POST" | "DELETE";
  title: string;
  description: string;
  confirmLabel: string;
  destructive?: boolean;
}

export function EventModerationButtons({
  eventId,
  verified = false,
  blacklisted = false,
  allowVerify = true,
  allowBlacklist = true,
}: EventModerationButtonsProps) {
  const router = useRouter();
  const [pending, setPending] = useState<PendingAction | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function confirm() {
    if (!pending) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(pending.path, { method: pending.method });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        setError(body?.error?.message ?? "Action failed.");
        return;
      }
      setPending(null);
      router.refresh();
    } catch {
      setError("Network error.");
    } finally {
      setBusy(false);
    }
  }

  function askVerify() {
    setError(null);
    setPending(
      verified
        ? {
            path: `/api/mod/events/${eventId}/verify`,
            method: "DELETE",
            title: "Unverify this event?",
            description:
              "The verified badge will be removed from the event card.",
            confirmLabel: "Unverify",
          }
        : {
            path: `/api/mod/events/${eventId}/verify`,
            method: "POST",
            title: "Verify this event?",
            description:
              "This marks the event as reviewed and confirmed as legitimate.",
            confirmLabel: "Verify",
          },
    );
  }

  function askBlacklist() {
    setError(null);
    setPending(
      blacklisted
        ? {
            path: `/api/mod/events/${eventId}/blacklist`,
            method: "DELETE",
            title: "Unblacklist this event?",
            description:
              "The event will become visible to everyone again.",
            confirmLabel: "Unblacklist",
          }
        : {
            path: `/api/mod/events/${eventId}/blacklist`,
            method: "POST",
            title: "Blacklist this event?",
            description:
              "The event will be hidden from the public list.",
            confirmLabel: "Blacklist",
            destructive: true,
          },
    );
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        {allowVerify && (
          <Button
            size="sm"
            variant="outline"
            disabled={busy}
            onClick={askVerify}
          >
            {verified ? "Unverify" : "Verify"}
          </Button>
        )}
        {allowBlacklist && (
          <Button
            size="sm"
            variant={blacklisted ? "outline" : "destructive"}
            disabled={busy}
            onClick={askBlacklist}
          >
            {blacklisted ? "Unblacklist" : "Blacklist"}
          </Button>
        )}
        {error && !pending && (
          <span className="text-xs text-destructive" role="alert">
            {error}
          </span>
        )}
      </div>

      <ConfirmDialog
        open={!!pending}
        onOpenChange={(open) => {
          if (!open) {
            setPending(null);
            setError(null);
          }
        }}
        title={pending?.title ?? ""}
        description={pending?.description ?? ""}
        confirmLabel={pending?.confirmLabel}
        destructive={pending?.destructive}
        busy={busy}
        error={error}
        onConfirm={confirm}
      />
    </>
  );
}
