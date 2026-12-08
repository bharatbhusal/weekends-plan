"use client";

import { useCallback, useRef, useState } from "react";
import { ApiError } from "@/lib/api-client";

/**
 * Small mutation helper: tracks busy/error state around an async function and
 * swallows errors into `error` so callers can render them inline.
 */
export function useMutation<TArgs extends unknown[], TResult>(
  mutation: (...args: TArgs) => Promise<TResult>,
) {
  const mutationRef = useRef(mutation);
  mutationRef.current = mutation;

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = useCallback(async (...args: TArgs): Promise<TResult | undefined> => {
    setBusy(true);
    setError(null);
    try {
      return await mutationRef.current(...args);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Network error.");
      return undefined;
    } finally {
      setBusy(false);
    }
  }, []);

  const reset = useCallback(() => setError(null), []);

  return { run, busy, error, reset };
}
