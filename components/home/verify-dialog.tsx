"use client";

import { NormalizedEvent } from "@/types/event";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { useVerifyEvent } from "@/hooks/use-moderation";

interface VerifyDialogProps {
  target: NormalizedEvent | null;
  verified: boolean;
  onOpenChange: (open: boolean) => void;
  onVerified: (id: string, verified: boolean) => void;
}

export function VerifyDialog({
  target,
  verified,
  onOpenChange,
  onVerified,
}: VerifyDialogProps) {
  const mutation = useVerifyEvent();

  async function confirm() {
    if (!target) return;
    const result = await mutation.run(target._id, !verified);
    if (result) {
      onVerified(target._id, result.verified);
      onOpenChange(false);
      mutation.reset();
    }
  }

  return (
    <ConfirmDialog
      open={!!target}
      onOpenChange={(open) => {
        onOpenChange(open);
        if (!open) mutation.reset();
      }}
      title={verified ? "Unverify this event?" : "Verify this event?"}
      description={
        verified
          ? "The verified badge will be removed from the event card."
          : "This marks the event as reviewed and confirmed as legitimate."
      }
      confirmLabel={verified ? "Unverify" : "Verify"}
      confirmVariant={verified ? "outline" : "success"}
      busy={mutation.busy}
      error={mutation.error}
      onConfirm={confirm}
    />
  );
}
