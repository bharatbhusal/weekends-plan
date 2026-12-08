"use client";

import { apiFetch } from "@/lib/api-client";
import { UserRole } from "@/types/user";
import { useMutation } from "./use-mutation";

export function useRoleMutation(userId: string) {
  return useMutation((role: Extract<UserRole, "user" | "moderator">) =>
    apiFetch<{ ok: boolean; role: UserRole }>(
      `/api/admin/users/${userId}/role`,
      {
        method: "PATCH",
        body: JSON.stringify({ role }),
      },
    ),
  );
}
