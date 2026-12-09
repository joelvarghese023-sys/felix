import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServiceClient } from "@/lib/supabase/server";
import { fetchStorageObjectRange } from "@/lib/storage/s3";
import { isStorageConfigured, isSupabaseConfigured } from "@/lib/env";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ objectId: string }> }
) {
  const { objectId } = await context.params;
  if (!isSupabaseConfigured() || !isStorageConfigured()) {
    return NextResponse.json({ error: "Media service unavailable" }, { status: 503 });
  }

  const service = createSupabaseServiceClient();
  if (!service) {
    return NextResponse.json({ error: "Service unavailable" }, { status: 503 });
  }

  const { data: obj } = await service
    .from("storage_objects")
    .select("object_key, mime_type, prefix_category, is_public, status")
    .eq("id", objectId)
    .maybeSingle();

  // Strictly block private/original/temp objects from public media endpoint
  if (
    !obj ||
    !obj.is_public ||
    obj.status !== "ready" ||
    obj.prefix_category === "original_audio" ||
    obj.prefix_category === "temp_upload"
  ) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const upstream = await fetchStorageObjectRange({ objectKey: obj.object_key });
  if (!upstream.ok) {
    return NextResponse.json({ error: "Media unavailable" }, { status: 404 });
  }

  const headers = new Headers();
  headers.set("Content-Type", obj.mime_type || "application/octet-stream");
  headers.set("Cache-Control", "public, max-age=86400, stale-while-revalidate=604800");
  headers.set("X-Content-Type-Options", "nosniff");
  return new NextResponse(upstream.body, { status: 200, headers });
}
