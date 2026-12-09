import { NextResponse, type NextRequest } from "next/server";
import { requireAdmin, logAdminAudit } from "@/lib/auth/guards";
import { createSupabaseServiceClient } from "@/lib/supabase/server";
import { uploadInitiateSchema } from "@/lib/validation/schemas";
import {
  ALLOWED_AUDIO_EXTENSIONS,
  ALLOWED_AUDIO_MIME_TYPES,
  ALLOWED_IMAGE_MIME_TYPES,
  sanitizeFilename,
} from "@/lib/utils";
import { getServerEnv, isStorageConfigured } from "@/lib/env";
import { assertStorageQuotaAllows } from "@/lib/storage/quota";
import {
  buildStorageObjectKey,
  initiateMultipartUpload,
  isCategoryPubliclyAccessible,
  signPutObjectUrl,
} from "@/lib/storage/s3";

const MULTIPART_THRESHOLD_BYTES = 20 * 1024 * 1024; // 20 MB

export async function POST(request: NextRequest) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  if (!isStorageConfigured()) {
    return NextResponse.json(
      { error: "Object storage (R2/B2/S3) is not configured yet." },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = uploadInitiateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", issues: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { filename, mimeType, sizeBytes, prefixCategory, trackId, sha256Checksum } = parsed.data;
  const safeFilename = sanitizeFilename(filename);
  const ext = safeFilename.includes(".") ? `.${safeFilename.split(".").pop()}` : "";

  const isAudioCategory =
    prefixCategory === "original_audio" ||
    prefixCategory === "streaming_audio" ||
    prefixCategory === "comparison_audio";

  if (isAudioCategory) {
    if (!ALLOWED_AUDIO_EXTENSIONS.has(ext) && !ALLOWED_AUDIO_MIME_TYPES.has(mimeType)) {
      return NextResponse.json(
        { error: "Unsupported audio file format. Allowed: MP3, WAV, FLAC, M4A, AAC, AIFF." },
        { status: 400 }
      );
    }
  } else if (prefixCategory === "artwork" || prefixCategory === "artist_photo") {
    if (!ALLOWED_IMAGE_MIME_TYPES.has(mimeType)) {
      return NextResponse.json(
        { error: "Unsupported image format. Allowed: JPEG, PNG, WebP, AVIF." },
        { status: 400 }
      );
    }
  }

  const service = createSupabaseServiceClient();
  if (!service) return NextResponse.json({ error: "Database unavailable" }, { status: 503 });

  const env = getServerEnv();
  const { data: settings } = await service
    .from("artist_settings")
    .select("max_upload_bytes")
    .eq("singleton_key", "default")
    .maybeSingle();

  const maxUploadBytes = Number(settings?.max_upload_bytes || env.maxAudioUploadBytes);
  if (sizeBytes > maxUploadBytes) {
    return NextResponse.json(
      { error: `File exceeds configurable upload limit of ${Math.round(maxUploadBytes / (1024 * 1024))} MB.` },
      { status: 413 }
    );
  }

  const quotaCheck = await assertStorageQuotaAllows(sizeBytes);
  if (!quotaCheck.allowed) {
    return NextResponse.json(
      { error: quotaCheck.reason, storageSummary: quotaCheck.summary },
      { status: 409 }
    );
  }

  let duplicateWarning: string | null = null;
  if (sha256Checksum) {
    const { data: dup } = await service
      .from("storage_objects")
      .select("id, object_key")
      .eq("sha256_checksum", sha256Checksum)
      .eq("status", "ready")
      .limit(1)
      .maybeSingle();
    if (dup) {
      duplicateWarning = `An identical file checksum already exists (${dup.object_key}).`;
    }
  }

  const objectId = crypto.randomUUID();
  const objectKey = buildStorageObjectKey({
    prefixCategory,
    safeFilename,
    objectId,
  });

  const isPublic = isCategoryPubliclyAccessible(prefixCategory);

  const { data: storageObj, error: objErr } = await service
    .from("storage_objects")
    .insert({
      id: objectId,
      provider: env.storageProvider,
      bucket: env.s3Bucket,
      object_key: objectKey,
      prefix_category: prefixCategory,
      mime_type: mimeType,
      size_bytes: sizeBytes,
      sha256_checksum: sha256Checksum || null,
      is_public: isPublic,
      status: "pending",
      uploaded_by: guard.auth.userId,
    })
    .select("*")
    .single();

  if (objErr || !storageObj) {
    return NextResponse.json({ error: objErr?.message || "Failed to register storage object" }, { status: 500 });
  }

  const useMultipart = sizeBytes > MULTIPART_THRESHOLD_BYTES;
  let multipartUploadId: string | null = null;
  let presignedUrl: string | null = null;

  try {
    if (useMultipart) {
      const mp = await initiateMultipartUpload({ objectKey, contentType: mimeType });
      multipartUploadId = mp.uploadId;
    } else {
      presignedUrl = await signPutObjectUrl({
        objectKey,
        contentType: mimeType,
        expiresSeconds: 900,
      });
    }
  } catch (err) {
    await service.from("storage_objects").delete().eq("id", objectId);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to sign upload URL" },
      { status: 502 }
    );
  }

  const expiresAt = new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString();
  const { data: session, error: sessErr } = await service
    .from("upload_sessions")
    .insert({
      track_id: trackId || null,
      storage_object_id: objectId,
      upload_mode: useMultipart ? "multipart" : "single",
      multipart_upload_id: multipartUploadId,
      original_filename: filename,
      safe_filename: safeFilename,
      mime_type: mimeType,
      expected_size_bytes: sizeBytes,
      uploaded_bytes: 0,
      status: "initiated",
      expires_at: expiresAt,
      created_by: guard.auth.userId,
    })
    .select("*")
    .single();

  if (sessErr || !session) {
    return NextResponse.json({ error: sessErr?.message || "Failed to create upload session" }, { status: 500 });
  }

  await logAdminAudit({
    actorId: guard.auth.userId,
    action: "upload.initiate",
    entityType: "upload_sessions",
    entityId: session.id,
    metadata: { objectKey, prefixCategory, sizeBytes, mode: session.upload_mode },
  });

  const partSizeBytes = env.uploadPartSizeBytes;
  const totalParts = useMultipart ? Math.ceil(sizeBytes / partSizeBytes) : 1;

  return NextResponse.json(
    {
      sessionId: session.id,
      storageObjectId: objectId,
      objectKey,
      uploadMode: session.upload_mode,
      presignedUrl,
      multipartUploadId,
      partSizeBytes,
      totalParts,
      duplicateWarning,
      publicUrl: isPublic ? `/api/media/${objectId}` : null,
    },
    { status: 201 }
  );
}
