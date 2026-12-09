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

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ assetId: string }> }
) {
  const { assetId } = await context.params;
  const cors = buildCorsHeaders(request.headers.get("origin"));

  if (!isSupabaseConfigured() || !isStorageConfigured()) {
    return NextResponse.json({ error: "Storage unavailable" }, { status: 503, headers: cors });
  }

  const service = createSupabaseServiceClient();
  if (!service) {
    return NextResponse.json({ error: "Service unavailable" }, { status: 503, headers: cors });
  }

  const { data: comparison } = await service
    .from("audio_comparisons")
    .select("id, status")
    .or(`before_asset_id.eq.${assetId},after_asset_id.eq.${assetId}`)
    .maybeSingle();

  if (!comparison) {
    return NextResponse.json({ error: "Comparison audio not found" }, { status: 404, headers: cors });
  }

  if (comparison.status !== "published") {
    const auth = await getCurrentUserWithRole();
    if (!auth || auth.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403, headers: cors });
    }
  }

  const { data: asset } = await service
    .from("audio_assets")
    .select("id, mime_type, storage_objects(object_key, prefix_category)")
    .eq("id", assetId)
    .maybeSingle();

  const storageObj = Array.isArray(asset?.storage_objects)
    ? asset?.storage_objects[0]
    : asset?.storage_objects;

  if (!asset || !storageObj?.object_key || storageObj.prefix_category === "original_audio") {
    return NextResponse.json({ error: "Asset unavailable" }, { status: 404, headers: cors });
  }

  const upstream = await fetchStorageObjectRange({
    objectKey: storageObj.object_key,
    rangeHeader: request.headers.get("range"),
  });

  if (!upstream.ok && upstream.status !== 206) {
    return NextResponse.json({ error: "Stream failed" }, { status: 502, headers: cors });
  }

  const headers = new Headers(cors);
  headers.set("Content-Type", asset.mime_type || upstream.headers.get("content-type") || "audio/mpeg");
  headers.set("Accept-Ranges", "bytes");
  headers.set("Content-Disposition", "inline");
  headers.set("Cache-Control", comparison.status === "published" ? "public, max-age=3600" : "private, no-store");

  const len = upstream.headers.get("content-length");
  if (len) headers.set("Content-Length", len);
  const range = upstream.headers.get("content-range");
  if (range) headers.set("Content-Range", range);

  return new NextResponse(upstream.body, {
    status: upstream.status,
    headers,
  });
}
