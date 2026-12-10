"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/confirm-dialog";
import {
  useBlacklistEvent,
  useUnblacklistEvent,
  useVerifyEvent,
} from "@/hooks/use-moderation";

interface EventModerationButtonsProps {
  eventId: string;
  verified?: boolean;
  blacklisted?: boolean;
  allowVerify?: boolean;
  allowBlacklist?: boolean;
  onVerifiedChange?: (verified: boolean) => void;
  onBlacklistChange?: (blacklisted: boolean) => void;
}

type PendingKind = "verify" | "unverify" | "blacklist" | "unblacklist";

interface PendingAction {
  kind: PendingKind;
  title: string;
  description: string;
  confirmLabel: string;
  confirmVariant?: "success" | "destructive" | "outline" | "warning";
}

export function EventModerationButtons({
  eventId,
  verified = false,
  blacklisted = false,
  allowVerify = true,
  allowBlacklist = true,
  onVerifiedChange,
  onBlacklistChange,
}: EventModerationButtonsProps) {
  const router = useRouter();
  const [pending, setPending] = useState<PendingAction | null>(null);

  const verify = useVerifyEvent();
  const blacklist = useBlacklistEvent();
  const unblacklist = useUnblacklistEvent();

  const busy = verify.busy || blacklist.busy || unblacklist.busy;
  const error = verify.error ?? blacklist.error ?? unblacklist.error;

  function resetErrors() {
    verify.reset();
    blacklist.reset();
    unblacklist.reset();
  }

  async function confirm() {
    if (!pending) return;

    if (pending.kind === "verify" || pending.kind === "unverify") {
      const result = await verify.run(eventId, pending.kind === "verify");
      if (result) {
        onVerifiedChange?.(result.verified);
        setPending(null);
        router.refresh();
      }
      return;
    }

    if (pending.kind === "blacklist") {
      const result = await blacklist.run(eventId);
      if (result) {
        onBlacklistChange?.(true);
        setPending(null);
        router.refresh();
      }
      return;
    }

    const result = await unblacklist.run(eventId);
    if (result) {
      onBlacklistChange?.(false);
      setPending(null);
      router.refresh();
    }
  }

  function askVerify() {
    resetErrors();
    setPending(
      verified
        ? {
            kind: "unverify",
            title: "Unverify this event?",
            description:
              "The verified badge will be removed from the event card.",
            confirmLabel: "Unverify",
            confirmVariant: "outline",
          }
        : {
            kind: "verify",
            title: "Verify this event?",
            description:
              "This marks the event as reviewed and confirmed as legitimate.",
            confirmLabel: "Verify",
            confirmVariant: "success",
          },
    );
  }

  function askBlacklist() {
    resetErrors();
    setPending(
      blacklisted
        ? {
            kind: "unblacklist",
            title: "Unblacklist this event?",
            description: "The event will become visible to everyone again.",
            confirmLabel: "Unblacklist",
            confirmVariant: "outline",
          }
        : {
            kind: "blacklist",
            title: "Blacklist this event?",
            description: "The event will be hidden from the public list.",
            confirmLabel: "Blacklist",
            confirmVariant: "destructive",
          },
    );
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        {allowVerify && (
          <Button
            size="sm"
            variant={verified ? "outline" : "success"}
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
            resetErrors();
          }
        }}
        title={pending?.title ?? ""}
        description={pending?.description ?? ""}
        confirmLabel={pending?.confirmLabel}
        confirmVariant={pending?.confirmVariant}
        busy={busy}
        error={error}
        onConfirm={confirm}
      />
    </>
  );
}
