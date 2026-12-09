import { NextResponse, type NextRequest } from "next/server";
import { requireAdmin, logAdminAudit } from "@/lib/auth/guards";
import { createSupabaseServiceClient } from "@/lib/supabase/server";
import { uploadCompleteSchema } from "@/lib/validation/schemas";
import { completeMultipartUpload, headStorageObject } from "@/lib/storage/s3";
import type { AudioAssetKind } from "@/types/database";

export async function POST(request: NextRequest) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = uploadCompleteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", issues: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const service = createSupabaseServiceClient();
  if (!service) return NextResponse.json({ error: "Service unavailable" }, { status: 503 });

  const { data: session } = await service
    .from("upload_sessions")
    .select(
      "*, storage_objects(id, object_key, prefix_category, mime_type, size_bytes, is_public)"
    )
    .eq("id", parsed.data.sessionId)
    .maybeSingle();

  const storageObj = Array.isArray(session?.storage_objects)
    ? session?.storage_objects[0]
    : session?.storage_objects;

  if (!session || !storageObj) {
    return NextResponse.json({ error: "Upload session not found" }, { status: 404 });
  }

  if (session.status === "aborted") {
    return NextResponse.json({ error: "Upload session was aborted" }, { status: 400 });
  }

  if (session.upload_mode === "multipart") {
    if (!session.multipart_upload_id || !parsed.data.parts || parsed.data.parts.length === 0) {
      return NextResponse.json(
        { error: "Multipart parts list required to complete upload" },
        { status: 400 }
      );
    }
    await completeMultipartUpload({
      objectKey: storageObj.object_key,
      uploadId: session.multipart_upload_id,
      parts: parsed.data.parts,
    });
  }

  // Verify the uploaded object exists in cloud storage before marking ready
  const head = await headStorageObject(storageObj.object_key);
  if (!head.exists || head.contentLength <= 0) {
    await service
      .from("upload_sessions")
      .update({ status: "failed", error_message: "Uploaded object missing or empty in storage" })
      .eq("id", session.id);
    return NextResponse.json(
      { error: "Uploaded object could not be verified in object storage." },
      { status: 400 }
    );
  }

  await Promise.all([
    service
      .from("storage_objects")
      .update({ status: "ready", size_bytes: head.contentLength })
      .eq("id", storageObj.id),
    service
      .from("upload_sessions")
      .update({ status: "completed", uploaded_bytes: head.contentLength })
      .eq("id", session.id),
  ]);

  let createdAssetId: string | null = null;
  const isAudioUpload =
    storageObj.prefix_category === "original_audio" ||
    storageObj.prefix_category === "streaming_audio" ||
    storageObj.prefix_category === "comparison_audio";

  if (isAudioUpload) {
    const inferredKind: AudioAssetKind =
      parsed.data.assetKind ||
      (storageObj.prefix_category === "streaming_audio"
        ? "streaming"
        : storageObj.prefix_category === "comparison_audio"
          ? "preview"
          : "original");

    if (session.track_id && (inferredKind === "original" || inferredKind === "streaming")) {
      await service
        .from("audio_assets")
        .update({ is_primary: false })
        .eq("track_id", session.track_id)
        .eq("asset_kind", inferredKind);
    }

    const { data: asset } = await service
      .from("audio_assets")
      .insert({
        track_id: session.track_id || null,
        asset_kind: inferredKind,
        storage_object_id: storageObj.id,
        mime_type: storageObj.mime_type,
        file_size_bytes: head.contentLength,
        duration_seconds: parsed.data.durationSeconds ?? 0,
        sample_rate_hz: parsed.data.sampleRateHz ?? null,
        bitrate_kbps: parsed.data.bitrateKbps ?? null,
        channels: parsed.data.channels ?? 2,
        waveform_peaks: parsed.data.waveformPeaks ?? null,
        is_primary: true,
      })
      .select("id")
      .single();

    createdAssetId = asset?.id || null;

    if (session.track_id) {
      const updates: Record<string, unknown> = {};
      if (parsed.data.durationSeconds && parsed.data.durationSeconds > 0) {
        updates.duration_seconds = parsed.data.durationSeconds;
      }
      if (inferredKind === "streaming") {
        updates.status = "ready";
      } else if (inferredKind === "original") {
        updates.status = "processing";
      }
      if (Object.keys(updates).length > 0) {
        await service.from("tracks").update(updates).eq("id", session.track_id);
      }
    }
  }

  await logAdminAudit({
    actorId: guard.auth.userId,
    action: "upload.complete",
    entityType: "storage_objects",
    entityId: storageObj.id,
    metadata: {
      sessionId: session.id,
      sizeBytes: head.contentLength,
      createdAssetId,
    },
  });

  return NextResponse.json({
    ok: true,
    storageObjectId: storageObj.id,
    audioAssetId: createdAssetId,
    sizeBytes: head.contentLength,
    publicUrl: storageObj.is_public ? `/api/media/${storageObj.id}` : null,
  });
}
