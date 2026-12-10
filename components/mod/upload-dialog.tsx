"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface ApiErrorBody {
  error?: { code?: string; message?: string };
}

interface UploadDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function UploadDialog({ open, onOpenChange }: UploadDialogProps) {
  const router = useRouter();
  const [url, setUrl] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [uploaded, setUploaded] = useState(false);

  function reset() {
    setUrl("");
    setError(null);
    setUploaded(false);
  }

  async function upload() {
    setBusy(true);
    setError(null);
    setUploaded(false);
    try {
      const res = await fetch("/api/mod/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });
      const body: ApiErrorBody = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(body.error?.message ?? "Request failed.");
        return;
      }
      setUploaded(true);
      setUrl("");
      router.refresh();
    } catch {
      setError("Network error. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (!next) reset();
      }}
    >
      <DialogContent
        className="max-w-2xl"
        onOpenAutoFocus={(event) => event.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle>Upload event</DialogTitle>
          <DialogDescription>
            Paste the event page URL and we&apos;ll fetch the details for you.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <form
            className="flex flex-col gap-2 sm:flex-row"
            onSubmit={(event) => {
              event.preventDefault();
              if (url.trim() && !busy) upload();
            }}
          >
            <label htmlFor="upload-url" className="sr-only">
              Event URL
            </label>
            <Input
              id="upload-url"
              type="url"
              value={url}
              onChange={(event) => setUrl(event.target.value)}
              placeholder="https://lu.ma/… or https://community.uipath.com/…"
              className="flex-1"
            />
            <Button type="submit" disabled={!url.trim() || busy}>
              {busy ? "Uploading…" : "Upload"}
            </Button>
          </form>

          {error && (
            <div
              role="alert"
              className="rounded-md border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
            >
              {error}
            </div>
          )}

          {uploaded && (
            <div
              role="status"
              className="rounded-md border border-success/40 bg-success/10 px-4 py-3 text-sm text-success"
            >
              Event uploaded. It is now live on the home page.
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
