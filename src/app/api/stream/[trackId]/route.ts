import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServiceClient } from "@/lib/supabase/server";
import { getCurrentUserWithRole } from "@/lib/auth/guards";
import { fetchStorageObjectRange } from "@/lib/storage/s3";
import { getPublicEnv, isStorageConfigured, isSupabaseConfigured } from "@/lib/env";

function buildCorsHeaders(origin: string | null) {
  const { appUrl } = getPublicEnv();
  const allowed = origin && (origin === appUrl || origin.startsWith("http://localhost:")) ? origin : appUrl;
  return {
    "Access-Control-Allow-Origin": allowed,
    "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
    "Access-Control-Allow-Headers": "Range, Content-Type",
    "Access-Control-Expose-Headers": "Accept-Ranges, Content-Range, Content-Length, Content-Type",
    Vary: "Origin",
  };
}

export async function OPTIONS(request: NextRequest) {
  return new NextResponse(null, {
    status: 204,
    headers: buildCorsHeaders(request.headers.get("origin")),
  });
}

async function handleAudioStream(
  request: NextRequest,
  trackId: string,
  method: "GET" | "HEAD"
) {
  const cors = buildCorsHeaders(request.headers.get("origin"));

  if (!isSupabaseConfigured() || !isStorageConfigured()) {
    return NextResponse.json(
      { error: "Streaming backend not configured" },
      { status: 503, headers: cors }
    );
  }

  const service = createSupabaseServiceClient();
  if (!service) {
    return NextResponse.json({ error: "Service unavailable" }, { status: 503, headers: cors });
  }

  const { data: track } = await service
    .from("tracks")
    .select("id, status, visibility")
    .eq("id", trackId)
    .maybeSingle();

  if (!track) {
    return NextResponse.json({ error: "Track not found" }, { status: 404, headers: cors });
  }

  const isPubliclyStreamable =
    track.status === "published" && (track.visibility === "public" || track.visibility === "unlisted");

  if (!isPubliclyStreamable) {
    const auth = await getCurrentUserWithRole();
    if (!auth || auth.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403, headers: cors });
    }
  }

  // Strictly select ONLY optimized 'streaming' asset; NEVER expose 'original' audio!
  const { data: asset } = await service
    .from("audio_assets")
    .select("id, mime_type, storage_object_id, storage_objects(object_key, prefix_category, status)")
    .eq("track_id", trackId)
    .eq("asset_kind", "streaming")
    .eq("is_primary", true)
    .maybeSingle();

  const storageObj = Array.isArray(asset?.storage_objects)
    ? asset?.storage_objects[0]
    : asset?.storage_objects;

  if (!asset || !storageObj?.object_key || storageObj.prefix_category === "original_audio") {
    return NextResponse.json(
      { error: "Streaming audio asset unavailable" },
      { status: 404, headers: cors }
    );
  }

  const rangeHeader = request.headers.get("range");
  const upstream = await fetchStorageObjectRange({
    objectKey: storageObj.object_key,
    rangeHeader,
  });

  if (!upstream.ok && upstream.status !== 206) {
    return NextResponse.json(
      { error: "Audio stream failed upstream" },
      { status: upstream.status === 404 ? 404 : 502, headers: cors }
    );
  }

  const headers = new Headers(cors);
  headers.set("Content-Type", asset.mime_type || upstream.headers.get("content-type") || "audio/mpeg");
  headers.set("Accept-Ranges", "bytes");
  headers.set("Content-Disposition", "inline");
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set(
    "Cache-Control",
    isPubliclyStreamable ? "public, max-age=3600" : "private, no-store"
  );

  const contentLength = upstream.headers.get("content-length");
  if (contentLength) headers.set("Content-Length", contentLength);

  const contentRange = upstream.headers.get("content-range");
  if (contentRange) headers.set("Content-Range", contentRange);

  return new NextResponse(method === "HEAD" ? null : upstream.body, {
    status: upstream.status,
    headers,
  });
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ trackId: string }> }
) {
  const { trackId } = await context.params;
  return handleAudioStream(request, trackId, "GET");
}

export async function HEAD(
  request: NextRequest,
  context: { params: Promise<{ trackId: string }> }
) {
  const { trackId } = await context.params;
  return handleAudioStream(request, trackId, "HEAD");
}
