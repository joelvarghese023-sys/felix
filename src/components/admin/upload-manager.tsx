"use client";

import React, { useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, RefreshCw, UploadCloud, X } from "lucide-react";
import { uploadFileDirect } from "@/lib/upload-client";
import { Button } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { cn, formatBytes, slugify } from "@/lib/utils";
import type { AudioAssetKind, StoragePrefixCategory } from "@/types/database";

interface UploadQueueItem {
  localId: string;
  file: File;
  progress: number;
  status: "queued" | "uploading" | "done" | "error" | "cancelled";
  error?: string;
  warning?: string | null;
  trackId?: string | null;
  controller?: AbortController;
}

export function UploadManager({
  targetTrackId,
  prefixCategory = "original_audio",
  assetKind = "original",
  autoCreateTracks = true,
  onUploaded,
}: {
  targetTrackId?: string | null;
  prefixCategory?: StoragePrefixCategory;
  assetKind?: AudioAssetKind;
  autoCreateTracks?: boolean;
  onUploaded?: (result: {
    trackId?: string | null;
    storageObjectId: string;
    audioAssetId: string | null;
    publicUrl: string | null;
  }) => void;
}) {
  const { notify } = useToast();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [items, setItems] = useState<UploadQueueItem[]>([]);
  const [dragging, setDragging] = useState(false);

  const startUpload = async (item: UploadQueueItem) => {
    const controller = new AbortController();
    setItems((prev) =>
      prev.map((x) =>
        x.localId === item.localId
          ? { ...x, status: "uploading", progress: 0, error: undefined, controller }
          : x
      )
    );

    try {
      let resolvedTrackId = item.trackId ?? targetTrackId ?? null;

      // Create draft track record automatically for batch audio uploads
      if (!resolvedTrackId && autoCreateTracks) {
        const cleanTitle = item.file.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ");
        const trackRes = await fetch("/api/admin/tracks", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: cleanTitle,
            slug: `${slugify(cleanTitle) || "track"}-${crypto.randomUUID().slice(0, 5)}`,
            artist_name: "musicbyfelix",
            status: "draft",
          }),
        });
        const trackJson = await trackRes.json();
        if (!trackRes.ok) {
          throw new Error(trackJson.error || "Failed to initialize draft track record");
        }
        resolvedTrackId = trackJson.track.id;
      }

      const res = await uploadFileDirect({
        file: item.file,
        prefixCategory,
        trackId: resolvedTrackId,
        assetKind,
        signal: controller.signal,
        onProgress: (pct) => {
          setItems((prev) =>
            prev.map((x) => (x.localId === item.localId ? { ...x, progress: pct } : x))
          );
        },
      });

      setItems((prev) =>
        prev.map((x) =>
          x.localId === item.localId
            ? {
                ...x,
                status: "done",
                progress: 100,
                warning: res.duplicateWarning,
                trackId: resolvedTrackId,
              }
            : x
        )
      );

      notify({
        title: "Upload verified",
        description: `${item.file.name} uploaded directly to cloud storage.`,
        type: "success",
      });

      onUploaded?.({
        trackId: resolvedTrackId,
        storageObjectId: res.storageObjectId,
        audioAssetId: res.audioAssetId,
        publicUrl: res.publicUrl,
      });
    } catch (err) {
      const isAbort = err instanceof DOMException && err.name === "AbortError";
      setItems((prev) =>
        prev.map((x) =>
          x.localId === item.localId
            ? {
                ...x,
                status: isAbort ? "cancelled" : "error",
                error: isAbort
                  ? "Cancelled and cleaned up"
                  : err instanceof Error
                    ? err.message
                    : "Upload failed",
              }
            : x
        )
      );
    }
  };

  const enqueueFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const newItems: UploadQueueItem[] = Array.from(fileList).map((file) => ({
      localId: crypto.randomUUID(),
      file,
      progress: 0,
      status: "queued",
      trackId: targetTrackId,
    }));
    setItems((prev) => [...newItems, ...prev]);
    newItems.forEach((item) => {
      startUpload(item);
    });
  };

  const totalProgress =
    items.length > 0
      ? Math.round(items.reduce((acc, i) => acc + i.progress, 0) / items.length)
      : 0;

  return (
    <div className="space-y-4">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          enqueueFiles(e.dataTransfer.files);
        }}
        className={cn(
          "editorial-card flex flex-col items-center justify-center border-dashed p-8 text-center transition-colors",
          dragging ? "border-[#D4AF37] bg-[#D4AF37]/10" : "border-[var(--border-gold)]"
        )}
      >
        <UploadCloud className="h-9 w-9 text-[#D4AF37] mb-3" />
        <p className="font-serif-editorial text-2xl font-medium">
          Drop Studio Audio Files Here
        </p>
        <p className="mt-1 text-xs text-[var(--text-secondary)]">
          Supports MP3, WAV, FLAC, M4A, AAC, AIFF · Direct presigned & multipart upload (bypasses Next.js server)
        </p>
        <input
          ref={inputRef}
          type="file"
          multiple={!targetTrackId}
          accept=".mp3,.wav,.flac,.m4a,.aac,.aiff,.aif,audio/*"
          className="hidden"
          onChange={(e) => enqueueFiles(e.target.files)}
        />
        <Button
          type="button"
          variant="gold"
          size="md"
          className="mt-4"
          onClick={() => inputRef.current?.click()}
        >
          Browse Audio Files
        </Button>
      </div>

      {items.length > 0 && (
        <div className="editorial-card p-5 space-y-4">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold uppercase tracking-[0.14em] text-[var(--accent-gold)]">
              Upload Queue ({items.length} file{items.length === 1 ? "" : "s"})
            </span>
            <span className="font-mono text-[var(--text-muted)]">Total: {totalProgress}%</span>
          </div>

          <div className="h-1.5 w-full bg-[var(--border-subtle)]">
            <div
              className="h-full bg-[#D4AF37] transition-all"
              style={{ width: `${totalProgress}%` }}
            />
          </div>

          <ul className="space-y-2.5">
            {items.map((item) => (
              <li key={item.localId} className="border border-[var(--border-subtle)] p-3 text-xs space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{item.file.name}</p>
                    <p className="text-[11px] text-[var(--text-muted)]">
                      {formatBytes(item.file.size)} · {item.status} ({item.progress}%)
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {item.status === "uploading" && (
                      <button
                        type="button"
                        onClick={() => item.controller?.abort()}
                        aria-label="Cancel upload"
                        className="border border-[var(--border-subtle)] p-1.5 hover:text-red-400"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                    {(item.status === "error" || item.status === "cancelled") && (
                      <button
                        type="button"
                        onClick={() => startUpload(item)}
                        aria-label="Retry upload"
                        className="border border-[var(--border-gold)] p-1.5 text-[#D4AF37]"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                      </button>
                    )}
                    {item.status === "done" && (
                      <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                    )}
                  </div>
                </div>

                {item.error && <p className="text-red-400">{item.error}</p>}
                {item.warning && (
                  <p className="flex items-center gap-1.5 text-amber-400">
                    <AlertTriangle className="h-3.5 w-3.5" /> {item.warning}
                  </p>
                )}

                <div className="h-1 w-full bg-[var(--border-subtle)]">
                  <div
                    className={cn(
                      "h-full transition-all",
                      item.status === "error" ? "bg-red-500" : "bg-[#D4AF37]"
                    )}
                    style={{ width: `${item.progress}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
