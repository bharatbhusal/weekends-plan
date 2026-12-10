"use client";

import { useState } from "react";
import { NormalizedEvent } from "@/types/event";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useBlacklistEvent } from "@/hooks/use-moderation";
import { cn } from "@/lib/utils";

const BLACKLIST_REASONS = [
  "Spam",
  "Scam / fraud",
  "Selling courses",
  "Irrelevant / non-tech",
  "Duplicate",
  "Misleading",
  "Other",
];

interface BlacklistDialogProps {
  target: NormalizedEvent | null;
  onOpenChange: (open: boolean) => void;
  onBlacklisted: (id: string) => void;
}

export function BlacklistDialog({
  target,
  onOpenChange,
  onBlacklisted,
}: BlacklistDialogProps) {
  const [reason, setReason] = useState("");
  const [other, setOther] = useState("");
  const mutation = useBlacklistEvent();

  function reset() {
    setReason("");
    setOther("");
    mutation.reset();
  }

  async function submit() {
    if (!target) return;
    const finalReason = reason === "Other" ? other.trim() : reason;
    const result = await mutation.run(target._id, finalReason || undefined);
    if (result) {
      onBlacklisted(target._id);
      onOpenChange(false);
      reset();
    }
  }

  return (
    <Dialog
      open={!!target}
      onOpenChange={(open) => {
        onOpenChange(open);
        if (!open) reset();
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Blacklist event</DialogTitle>
          <DialogDescription className="line-clamp-2">
            {target?.title}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <fieldset className="space-y-2">
            <legend className="text-sm font-medium">Reason (optional)</legend>
            <div className="flex flex-wrap gap-2">
              {BLACKLIST_REASONS.map((item) => {
                const active = reason === item;
                return (
                  <button
                    key={item}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setReason(active ? "" : item)}
                    className={cn(
                      "rounded-full border px-3 py-1.5 text-sm transition-colors",
                      active
                        ? "border-destructive bg-destructive/15 text-destructive"
                        : "border-border text-muted-foreground hover:bg-accent",
                    )}
                  >
                    {item}
                  </button>
                );
              })}
            </div>
          </fieldset>

          {reason === "Other" && (
            <div className="space-y-2">
              <label htmlFor="blacklist-other" className="text-sm font-medium">
                Specific reason
              </label>
              <input
                id="blacklist-other"
                value={other}
                onChange={(event) => setOther(event.target.value)}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                placeholder="Describe why this event should be blacklisted"
              />
            </div>
          )}

          {mutation.error && (
            <p className="text-sm text-destructive" role="alert">
              {mutation.error}
            </p>
          )}
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={mutation.busy}
          >
            Cancel
          </Button>
          <Button
            variant="destructive"
            onClick={submit}
            disabled={mutation.busy}
          >
            {mutation.busy ? "Blacklisting…" : "Blacklist"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
