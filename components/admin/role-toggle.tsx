"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { UserRole } from "@/types/user";
import { useRoleMutation } from "@/hooks/use-role-mutation";

export function RoleToggle({
  userId,
  role,
}: {
  userId: string;
  role: UserRole;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const mutation = useRoleMutation(userId);

  if (role === "admin") {
    return null;
  }

  const nextRole: Extract<UserRole, "user" | "moderator"> =
    role === "moderator" ? "user" : "moderator";
  const promoting = nextRole === "moderator";

  async function confirm() {
    const result = await mutation.run(nextRole);
    if (result) {
      setOpen(false);
      router.refresh();
    }
  }

  return (
    <>
      <Button
        size="sm"
        variant={promoting ? "success" : "warning"}
        onClick={() => {
          mutation.reset();
          setOpen(true);
        }}
      >
        {promoting ? "Promote" : "Demote"}
      </Button>

      <ConfirmDialog
        open={open}
        onOpenChange={(next) => {
          if (!next) {
            setOpen(false);
            mutation.reset();
          }
        }}
        title={promoting ? "Promote to moderator?" : "Demote moderator?"}
        description={
          promoting
            ? "They will be able to upload, verify and blacklist events."
            : "They will lose access to moderation pages and actions."
        }
        confirmLabel={promoting ? "Promote" : "Demote"}
        confirmVariant={promoting ? "success" : "warning"}
        busy={mutation.busy}
        error={mutation.error}
        onConfirm={confirm}
      />
    </>
  );
}
