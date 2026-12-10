"use client";

import { apiFetch } from "@/lib/api-client";
import { useMutation } from "./use-mutation";

export function useVerifyEvent() {
  return useMutation((id: string, verified: boolean) =>
    apiFetch<{ ok: boolean; verified: boolean }>(
      `/api/mod/events/${id}/verify`,
      { method: verified ? "POST" : "DELETE" },
    ),
  );
}

export function useBlacklistEvent() {
  return useMutation((id: string, reason?: string) =>
    apiFetch<{ ok: boolean }>(`/api/mod/events/${id}/blacklist`, {
      method: "POST",
      body: JSON.stringify({ reason }),
    }),
  );
}

export function useUnblacklistEvent() {
  return useMutation((id: string) =>
    apiFetch<{ ok: boolean }>(`/api/mod/events/${id}/blacklist`, {
      method: "DELETE",
    }),
  );
}
