import type { AudioAssetKind, StoragePrefixCategory } from "@/types/database";

export interface ExtractedBrowserAudioMeta {
  durationSeconds?: number;
  sampleRateHz?: number;
  channels?: number;
  waveformPeaks?: number[];
}

export async function computeFileSha256(file: File): Promise<string | null> {
  try {
    if (file.size > 150 * 1024 * 1024) {
      // Skip full-buffer SHA-256 in browser for very large >150MB files to keep UI snappy
      return null;
    }
    const buf = await file.arrayBuffer();
    const digest = await crypto.subtle.digest("SHA-256", buf);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  } catch {
    return null;
  }
}

export async function extractBrowserAudioMetadata(
  file: File
): Promise<ExtractedBrowserAudioMeta> {
  const result: ExtractedBrowserAudioMeta = {};

  // Always try fast HTMLAudioElement metadata first for duration
  try {
    const duration = await new Promise<number>((resolve) => {
      const url = URL.createObjectURL(file);
      const audio = new Audio();
      audio.preload = "metadata";
      audio.onloadedmetadata = () => {
        const d = Number.isFinite(audio.duration) ? audio.duration : 0;
        URL.revokeObjectURL(url);
        resolve(d);
      };
      audio.onerror = () => {
        URL.revokeObjectURL(url);
        resolve(0);
      };
      audio.src = url;
    });
    if (duration > 0) result.durationSeconds = Number(duration.toFixed(2));
  } catch {
    // Ignore
  }

  // Only decode full waveform peaks in browser for smaller files (<= 35 MB)
  if (file.size <= 35 * 1024 * 1024 && typeof window !== "undefined") {
    try {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (Ctx) {
        const ctx = new Ctx();
        const arrayBuf = await file.arrayBuffer();
        const decoded = await ctx.decodeAudioData(arrayBuf);
        result.durationSeconds = Number(decoded.duration.toFixed(2));
        result.sampleRateHz = decoded.sampleRate;
        result.channels = decoded.numberOfChannels;

        const channelData = decoded.getChannelData(0);
        const targetBins = 320;
        const step = Math.max(1, Math.floor(channelData.length / targetBins));
        const peaks: number[] = [];
        for (let i = 0; i < targetBins; i++) {
          let max = 0;
          const start = i * step;
          const end = Math.min(channelData.length, start + step);
          for (let j = start; j < end; j++) {
            const v = Math.abs(channelData[j] || 0);
            if (v > max) max = v;
          }
          peaks.push(Number(max.toFixed(3)));
        }
        result.waveformPeaks = peaks;
        await ctx.close().catch(() => {});
      }
    } catch {
      // Browser could not decode codec (e.g. AIFF/some FLAC) — FFmpeg CLI handles it
    }
  }

  return result;
}

function putChunkWithProgress(
  url: string,
  body: Blob | File,
  headers: Record<string, string>,
  signal: AbortSignal,
  onLoadedBytes: (loaded: number) => void
): Promise<{ etag: string }> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url, true);
    for (const [k, v] of Object.entries(headers)) {
      xhr.setRequestHeader(k, v);
    }

    const onAbort = () => {
      xhr.abort();
      reject(new DOMException("Upload aborted", "AbortError"));
    };
    signal.addEventListener("abort", onAbort, { once: true });

    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable) onLoadedBytes(ev.loaded);
    };

    xhr.onload = () => {
      signal.removeEventListener("abort", onAbort);
      if (xhr.status >= 200 && xhr.status < 300) {
        const etag = xhr.getResponseHeader("ETag") || `"part-${Date.now()}"`;
        resolve({ etag });
      } else {
        reject(new Error(`Storage upload failed with HTTP ${xhr.status}`));
      }
    };

    xhr.onerror = () => {
      signal.removeEventListener("abort", onAbort);
      reject(new Error("Network error during direct storage upload (check CORS configuration)."));
    };

    xhr.send(body);
  });
}

export async function uploadFileDirect(params: {
  file: File;
  prefixCategory: StoragePrefixCategory;
  trackId?: string | null;
  assetKind?: AudioAssetKind;
  signal: AbortSignal;
  onProgress: (pct: number) => void;
  onSessionStarted?: (sessionId: string) => void;
}): Promise<{
  storageObjectId: string;
  audioAssetId: string | null;
  publicUrl: string | null;
  duplicateWarning: string | null;
  audioMeta: ExtractedBrowserAudioMeta;
}> {
  const { file, prefixCategory, trackId, assetKind, signal, onProgress, onSessionStarted } = params;

  const isAudio =
    prefixCategory === "original_audio" ||
    prefixCategory === "streaming_audio" ||
    prefixCategory === "comparison_audio";

  const [sha256Checksum, audioMeta] = await Promise.all([
    computeFileSha256(file),
    isAudio ? extractBrowserAudioMetadata(file) : Promise.resolve({} as ExtractedBrowserAudioMeta),
  ]);

  const initRes = await fetch("/api/admin/uploads/initiate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal,
    body: JSON.stringify({
      filename: file.name,
      mimeType: file.type || "application/octet-stream",
      sizeBytes: file.size,
      prefixCategory,
      trackId: trackId || null,
      sha256Checksum,
    }),
  });

  const initData = await initRes.json();
  if (!initRes.ok) {
    throw new Error(initData.error || "Failed to initiate direct upload");
  }

  const sessionId: string = initData.sessionId;
  onSessionStarted?.(sessionId);

  try {
    const completedParts: Array<{ partNumber: number; etag: string }> = [];

    if (initData.uploadMode === "multipart") {
      const partSize: number = initData.partSizeBytes;
      const totalParts: number = initData.totalParts;
      let uploadedBeforePart = 0;

      for (let partNum = 1; partNum <= totalParts; partNum++) {
        if (signal.aborted) throw new DOMException("Upload aborted", "AbortError");
        const start = (partNum - 1) * partSize;
        const end = Math.min(file.size, start + partSize);
        const chunk = file.slice(start, end);

        const partUrlRes = await fetch("/api/admin/uploads/part-url", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal,
          body: JSON.stringify({ sessionId, partNumber: partNum }),
        });
        const partUrlData = await partUrlRes.json();
        if (!partUrlRes.ok) {
          throw new Error(partUrlData.error || `Failed to get URL for part ${partNum}`);
        }

        const { etag } = await putChunkWithProgress(
          partUrlData.partUrl,
          chunk,
          {},
          signal,
          (loaded) => {
            const pct = Math.min(99, Math.round(((uploadedBeforePart + loaded) / file.size) * 100));
            onProgress(pct);
          }
        );

        uploadedBeforePart += chunk.size;
        completedParts.push({ partNumber: partNum, etag });
      }
    } else {
      await putChunkWithProgress(
        initData.presignedUrl,
        file,
        { "Content-Type": file.type || "application/octet-stream" },
        signal,
        (loaded) => {
          onProgress(Math.min(99, Math.round((loaded / file.size) * 100)));
        }
      );
    }

    const completeRes = await fetch("/api/admin/uploads/complete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sessionId,
        parts: completedParts.length > 0 ? completedParts : undefined,
        durationSeconds: audioMeta.durationSeconds,
        sampleRateHz: audioMeta.sampleRateHz,
        channels: audioMeta.channels,
        waveformPeaks: audioMeta.waveformPeaks,
        assetKind,
      }),
    });

    const completeData = await completeRes.json();
    if (!completeRes.ok) {
      throw new Error(completeData.error || "Upload completion verification failed");
    }

    onProgress(100);

    return {
      storageObjectId: completeData.storageObjectId,
      audioAssetId: completeData.audioAssetId,
      publicUrl: completeData.publicUrl || initData.publicUrl,
      duplicateWarning: initData.duplicateWarning || null,
      audioMeta,
    };
  } catch (err) {
    // Cleanup aborted/failed upload session on storage provider
    await fetch("/api/admin/uploads/abort", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId }),
    }).catch(() => {});
    throw err;
  }
}
