import { NextRequest, NextResponse } from "next/server";
import fs from "node:fs";
import path from "node:path";
import audioManifestRaw from "@/lib/data/audio-manifest.json";
import { getServerEnv } from "@/lib/env";

interface AudioManifestEntry {
  fileName: string;
  title: string;
  mimeType?: string;
  sizeBytes?: number;
  durationSeconds?: number;
  sha256?: string | null;
  localPath?: string | null;
  githubAssetId?: number | null;
  githubAssetUrl?: string | null;
  waveformPeaks?: number[] | null;
}

interface AudioManifest {
  updatedAt?: string;
  repo: string;
  releaseTag: string;
  tracks: Record<string, AudioManifestEntry>;
}

const SLUG_RE = /^[a-z0-9][a-z0-9-]{0,95}$/;

function getManifest(): AudioManifest {
  return audioManifestRaw as AudioManifest;
}

function safeMimeType(entry: AudioManifestEntry): string {
  if (entry.mimeType && entry.mimeType.startsWith("audio/")) {
    return entry.mimeType;
  }
  const ext = path.extname(entry.fileName || "").toLowerCase();
  if (ext === ".wav") return "audio/wav";
  if (ext === ".flac") return "audio/flac";
  if (ext === ".m4a") return "audio/mp4";
  if (ext === ".aac") return "audio/aac";
  if (ext === ".ogg") return "audio/ogg";
  return "audio/mpeg";
}

function parseByteRange(rangeHeader: string | null, totalSize: number): { start: number; end: number } | null {
  if (!rangeHeader || !rangeHeader.startsWith("bytes=")) return null;
  const spec = rangeHeader.replace("bytes=", "").split(",")[0]?.trim();
  if (!spec) return null;
  const [startStr, endStr] = spec.split("-");
  if (!startStr && !endStr) return null;

  let start = startStr ? Number.parseInt(startStr, 10) : NaN;
  let end = endStr ? Number.parseInt(endStr, 10) : NaN;

  if (Number.isNaN(start) && !Number.isNaN(end)) {
    start = Math.max(0, totalSize - end);
    end = totalSize - 1;
  } else if (!Number.isNaN(start) && Number.isNaN(end)) {
    end = totalSize - 1;
  }

  if (
    Number.isNaN(start) ||
    Number.isNaN(end) ||
    start < 0 ||
    start >= totalSize ||
    end < start
  ) {
    return null;
  }

  return { start, end: Math.min(end, totalSize - 1) };
}

function baseHeaders(contentType: string, cacheControl: string): Headers {
  const headers = new Headers();
  headers.set("Content-Type", contentType);
  headers.set("Accept-Ranges", "bytes");
  headers.set("Cache-Control", cacheControl);
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Cross-Origin-Resource-Policy", "same-origin");
  return headers;
}

async function resolveGithubSignedUrl(
  repo: string,
  assetId: number,
  token: string
): Promise<string | null> {
  const apiRes = await fetch(`https://api.github.com/repos/${repo}/releases/assets/${assetId}`, {
    method: "GET",
    headers: {
      Accept: "application/octet-stream",
      Authorization: `Bearer ${token}`,
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "musicbyfelix-audio-proxy",
    },
    redirect: "manual",
  });

  if (apiRes.status >= 300 && apiRes.status < 400) {
    return apiRes.headers.get("location");
  }

  if (apiRes.ok) {
    return apiRes.url || null;
  }

  return null;
}

async function handleAudioRequest(
  request: NextRequest,
  slug: string,
  isHead: boolean
): Promise<NextResponse> {
  if (!SLUG_RE.test(slug)) {
    return NextResponse.json({ error: "Invalid track slug" }, { status: 400 });
  }

  const manifest = getManifest();
  const entry = manifest.tracks[slug];
  if (!entry) {
    return NextResponse.json({ error: "Track audio not found" }, { status: 404 });
  }

  const env = getServerEnv();
  const contentType = safeMimeType(entry);
  const rangeHeader = request.headers.get("range");
  const repo = env.githubAudioRepo || manifest.repo;

  // 1. Stream from GitHub Releases (supports private repos securely via redirect: "manual")
  if (entry.githubAssetId || entry.githubAssetUrl) {
    let downloadUrl: string | null = entry.githubAssetUrl || null;

    if (entry.githubAssetId && env.githubAudioToken) {
      downloadUrl = await resolveGithubSignedUrl(repo, entry.githubAssetId, env.githubAudioToken);
    }

    if (downloadUrl) {
      const upstreamHeaders = new Headers();
      if (rangeHeader) upstreamHeaders.set("Range", rangeHeader);
      upstreamHeaders.set("User-Agent", "musicbyfelix-audio-proxy");

      const upstream = await fetch(downloadUrl, {
        method: isHead ? "HEAD" : "GET",
        headers: upstreamHeaders,
      });

      if (upstream.ok || upstream.status === 206) {
        const headers = baseHeaders(
          contentType,
          "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800"
        );
        const contentLength = upstream.headers.get("content-length");
        const contentRange = upstream.headers.get("content-range");
        if (contentLength) headers.set("Content-Length", contentLength);
        if (contentRange) headers.set("Content-Range", contentRange);

        return new NextResponse(isHead ? null : upstream.body, {
          status: upstream.status,
          headers,
        });
      }

      if (upstream.status === 416) {
        return new NextResponse(null, { status: 416, headers: baseHeaders(contentType, "no-store") });
      }
    }
  }

  // 2. Local filesystem fallback for development before GitHub Release push
  const safeFile = path.basename(entry.fileName || "");
  if (safeFile) {
    const audioDir = path.resolve(process.cwd(), "public", "audio");
    const filePath = path.resolve(audioDir, safeFile);

    if (filePath.startsWith(audioDir + path.sep) && fs.existsSync(filePath)) {
      const stat = fs.statSync(filePath);
      const totalSize = stat.size;
      const range = parseByteRange(rangeHeader, totalSize);

      if (rangeHeader && !range) {
        const headers = baseHeaders(contentType, "no-store");
        headers.set("Content-Range", `bytes */${totalSize}`);
        return new NextResponse(null, { status: 416, headers });
      }

      const start = range ? range.start : 0;
      const end = range ? range.end : totalSize - 1;
      const chunkLength = end - start + 1;
      const headers = baseHeaders(contentType, "public, max-age=300");
      headers.set("Content-Length", String(chunkLength));
      if (range) {
        headers.set("Content-Range", `bytes ${start}-${end}/${totalSize}`);
      }

      if (isHead) {
        return new NextResponse(null, { status: range ? 206 : 200, headers });
      }

      const nodeStream = fs.createReadStream(filePath, { start, end });
      const webStream = new ReadableStream({
        start(controller) {
          nodeStream.on("data", (chunk) => controller.enqueue(chunk));
          nodeStream.on("end", () => controller.close());
          nodeStream.on("error", (err) => controller.error(err));
        },
        cancel() {
          nodeStream.destroy();
        },
      });

      return new NextResponse(webStream, {
        status: range ? 206 : 200,
        headers,
      });
    }
  }

  return NextResponse.json(
    {
      error:
        "Audio file is registered in manifest but not yet uploaded to GitHub Releases or local public/audio/.",
    },
    { status: 404 }
  );
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  return handleAudioRequest(request, slug, false);
}

export async function HEAD(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  return handleAudioRequest(request, slug, true);
}
