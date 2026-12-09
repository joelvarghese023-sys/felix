import { NextResponse, type NextRequest } from "next/server";
import { requireAdmin, logAdminAudit } from "@/lib/auth/guards";
import { createSupabaseServiceClient } from "@/lib/supabase/server";
import { trackInputSchema } from "@/lib/validation/schemas";
import { deleteStorageObject } from "@/lib/storage/s3";
import { isStorageConfigured } from "@/lib/env";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  const service = createSupabaseServiceClient();
  if (!service) return NextResponse.json({ error: "Service unavailable" }, { status: 503 });

  const { data, error } = await service
    .from("tracks")
    .select(
      `
      *,
      album:albums(id, slug, title),
      audio_assets(*, storage_objects(id, object_key, prefix_category, size_bytes, status))
    `
    )
    .eq("id", id)
    .maybeSingle();

  if (error || !data) return NextResponse.json({ error: "Track not found" }, { status: 404 });
  return NextResponse.json({ track: data });
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const service = createSupabaseServiceClient();
  if (!service) return NextResponse.json({ error: "Service unavailable" }, { status: 503 });

  const raw = body as Record<string, unknown>;

  // Handle duplicate action
  if (raw.action === "duplicate") {
    const { data: source } = await service.from("tracks").select("*").eq("id", id).maybeSingle();
    if (!source) return NextResponse.json({ error: "Track not found" }, { status: 404 });

    const { data: duplicated, error: dupErr } = await service
      .from("tracks")
      .insert({
        title: `${source.title} (Copy)`,
        slug: `${source.slug}-copy-${crypto.randomUUID().slice(0, 4)}`,
        artist_name: source.artist_name,
        featured_artists: source.featured_artists,
        composer: source.composer,
        producer: source.producer,
        mixing_engineer: source.mixing_engineer,
        mastering_engineer: source.mastering_engineer,
        primary_genre: source.primary_genre,
        subgenre: source.subgenre,
        mood: source.mood,
        bpm: source.bpm,
        musical_key: source.musical_key,
        description: source.description,
        copyright_info: source.copyright_info,
        album_id: source.album_id,
        track_order: source.track_order + 1,
        artwork_url: source.artwork_url,
        external_links: source.external_links,
        visibility: "private",
        status: "draft",
      })
      .select("*")
      .single();

    if (dupErr) return NextResponse.json({ error: dupErr.message }, { status: 400 });
    await logAdminAudit({
      actorId: guard.auth.userId,
      action: "track.duplicate",
      entityType: "tracks",
      entityId: duplicated.id,
      metadata: { sourceId: id },
    });
    return NextResponse.json({ track: duplicated }, { status: 201 });
  }

  // Handle registering browser-processed streaming asset or peaks for smaller compatible files
  if (raw.action === "register_streaming_from_asset" && typeof raw.waveformPeaks !== "undefined") {
    const { data: assets } = await service
      .from("audio_assets")
      .select("*")
      .eq("track_id", id)
      .order("created_at", { ascending: false });

    const streamingExisting = assets?.find((a) => a.asset_kind === "streaming");
    const originalExisting = assets?.find((a) => a.asset_kind === "original");

    if (streamingExisting) {
      await service
        .from("audio_assets")
        .update({
          waveform_peaks: raw.waveformPeaks,
          duration_seconds:
            typeof raw.durationSeconds === "number"
              ? raw.durationSeconds
              : streamingExisting.duration_seconds,
        })
        .eq("id", streamingExisting.id);
    } else if (
      originalExisting &&
      (originalExisting.mime_type === "audio/mpeg" ||
        originalExisting.mime_type === "audio/mp3" ||
        originalExisting.mime_type === "audio/mp4" ||
        originalExisting.mime_type === "audio/aac")
    ) {
      // Browser-compatible lossy file can register a streaming reference + peaks safely
      await service.from("audio_assets").insert({
        track_id: id,
        asset_kind: "streaming",
        storage_object_id: originalExisting.storage_object_id,
        mime_type: originalExisting.mime_type,
        file_size_bytes: originalExisting.file_size_bytes,
        duration_seconds:
          typeof raw.durationSeconds === "number"
            ? raw.durationSeconds
            : originalExisting.duration_seconds,
        waveform_peaks: raw.waveformPeaks,
        is_primary: true,
      });
      await service
        .from("tracks")
        .update({
          status: "ready",
          ...(typeof raw.durationSeconds === "number"
            ? { duration_seconds: raw.durationSeconds }
            : {}),
        })
        .eq("id", id);
    } else {
      return NextResponse.json(
        {
          error:
            "Lossless WAV/FLAC/AIFF masters require FFmpeg transcoding via `npm run process-audio` before publishing.",
        },
        { status: 400 }
      );
    }

    return NextResponse.json({ ok: true });
  }

  const partialSchema = trackInputSchema.partial();
  const parsed = partialSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", issues: parsed.error.flatten() },
      { status: 400 }
    );
  }

  // Enforce streaming asset prerequisite before allowing status = 'published'
  if (parsed.data.status === "published") {
    const { count } = await service
      .from("audio_assets")
      .select("id", { count: "exact", head: true })
      .eq("track_id", id)
      .eq("asset_kind", "streaming");

    if (!count || count === 0) {
      return NextResponse.json(
        {
          error:
            "Track cannot be published until an optimized streaming audio asset is processed and attached.",
        },
        { status: 400 }
      );
    }
  }

  const { data: updated, error } = await service
    .from("tracks")
    .update(parsed.data)
    .eq("id", id)
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  await logAdminAudit({
    actorId: guard.auth.userId,
    action: `track.update`,
    entityType: "tracks",
    entityId: id,
    metadata: { fields: Object.keys(parsed.data), status: updated.status },
  });

  return NextResponse.json({ track: updated });
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  const service = createSupabaseServiceClient();
  if (!service) return NextResponse.json({ error: "Service unavailable" }, { status: 503 });

  const { data: assets } = await service
    .from("audio_assets")
    .select("id, storage_object_id, storage_objects(id, object_key)")
    .eq("track_id", id);

  if (isStorageConfigured()) {
    for (const asset of assets || []) {
      const so = Array.isArray(asset.storage_objects)
        ? asset.storage_objects[0]
        : asset.storage_objects;
      if (so?.object_key) {
        try {
          await deleteStorageObject(so.object_key);
        } catch {
          // Best-effort remote deletion
        }
        await service.from("storage_objects").update({ status: "deleted" }).eq("id", so.id);
      }
    }
  }

  const { error } = await service.from("tracks").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  await logAdminAudit({
    actorId: guard.auth.userId,
    action: "track.delete",
    entityType: "tracks",
    entityId: id,
  });

  return NextResponse.json({ ok: true });
}
