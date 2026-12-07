"use client";

import { useState } from "react";
import { NormalizedEvent } from "@/types/event";
import { EventCard } from "@/components/event-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerDescription,
  DrawerFooter,
  DrawerClose,
} from "@/components/ui/drawer";

interface ApiErrorBody {
  error?: { code?: string; message?: string };
}

interface UploadDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function UploadDrawer({ open, onOpenChange }: UploadDrawerProps) {
  const [url, setUrl] = useState("");
  const [preview, setPreview] = useState<NormalizedEvent | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<"resolve" | "upload" | null>(null);
  const [uploaded, setUploaded] = useState(false);

  function reset() {
    setUrl("");
    setPreview(null);
    setError(null);
    setUploaded(false);
  }

  async function call(path: string) {
    const mode = path.endsWith("resolve") ? "resolve" : "upload";
    setBusy(mode);
    setError(null);
    setUploaded(false);
    try {
      const res = await fetch(path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });
      const body: ApiErrorBody & { event?: NormalizedEvent } = await res
        .json()
        .catch(() => ({}));
      if (!res.ok) {
        setError(body.error?.message ?? "Request failed.");
        if (mode === "resolve") setPreview(null);
        return;
      }
      if (mode === "resolve") {
        setPreview(body.event ?? null);
      } else {
        setPreview(null);
        setUploaded(true);
        setUrl("");
      }
    } catch {
      setError("Network error. Try again.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <Drawer
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (!next) reset();
      }}
    >
      <DrawerContent className="max-h-[90vh]">
        <div className="mx-auto w-full max-w-2xl overflow-y-auto px-6 py-4">
          <DrawerHeader className="px-0">
            <DrawerTitle>Upload event</DrawerTitle>
            <DrawerDescription>
              Paste a Luma, Meetup, Eventbrite, GoAvo or KonfHub event page
              URL. FOSS United and Communitie are not supported.
            </DrawerDescription>
          </DrawerHeader>

          <div className="space-y-4 py-2">
            <form
              className="flex flex-col gap-2 sm:flex-row"
              onSubmit={(event) => {
                event.preventDefault();
                if (url.trim()) call("/api/mod/upload/resolve");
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
                placeholder="https://lu.ma/… or https://konfhub.com/…"
                className="flex-1"
              />
              <Button
                type="submit"
                disabled={!url.trim() || busy !== null}
              >
                {busy === "resolve" ? "Fetching…" : "Fetch preview"}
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
                className="rounded-md border border-emerald-600/40 bg-emerald-600/10 px-4 py-3 text-sm text-emerald-500"
              >
                Event uploaded. It is now live on the home page.
              </div>
            )}

            {preview && (
              <div className="space-y-3">
                <EventCard event={preview} />
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    onClick={() => call("/api/mod/upload")}
                    disabled={busy !== null}
                  >
                    {busy === "upload" ? "Uploading…" : "Confirm upload"}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => setPreview(null)}
                    disabled={busy !== null}
                  >
                    Discard
                  </Button>
                </div>
              </div>
            )}
          </div>

          <DrawerFooter className="px-0">
            <DrawerClose asChild>
              <Button variant="outline">Close</Button>
            </DrawerClose>
          </DrawerFooter>
        </div>
      </DrawerContent>
    </Drawer>
  );
}
