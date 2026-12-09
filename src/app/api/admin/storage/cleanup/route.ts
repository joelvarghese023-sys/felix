import { NextResponse } from "next/server";
import { requireAdmin, logAdminAudit } from "@/lib/auth/guards";
import { createSupabaseServiceClient } from "@/lib/supabase/server";
import { abortMultipartUpload, deleteStorageObject } from "@/lib/storage/s3";
import { isStorageConfigured } from "@/lib/env";

export async function POST() {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  const service = createSupabaseServiceClient();
  if (!service) return NextResponse.json({ error: "Service unavailable" }, { status: 503 });

  const nowIso = new Date().toISOString();
  const twoHoursAgoIso = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();

  const { data: expiredSessions } = await service
    .from("upload_sessions")
    .select("id, upload_mode, multipart_upload_id, storage_object_id, storage_objects(object_key)")
    .in("status", ["initiated", "uploading"])
    .lt("expires_at", nowIso);

  const { data: orphanedObjects } = await service
    .from("storage_objects")
    .select("id, object_key")
    .in("status", ["pending", "orphaned"])
    .lt("created_at", twoHoursAgoIso);

  let cleanedSessions = 0;
  let cleanedObjects = 0;

  if (isStorageConfigured()) {
    for (const sess of expiredSessions || []) {
      const storageObj = Array.isArray(sess.storage_objects)
        ? sess.storage_objects[0]
        : sess.storage_objects;
      try {
        if (storageObj?.object_key) {
          if (sess.upload_mode === "multipart" && sess.multipart_upload_id) {
            await abortMultipartUpload({
              objectKey: storageObj.object_key,
              uploadId: sess.multipart_upload_id,
            });
          } else {
            await deleteStorageObject(storageObj.object_key);
          }
        }
      } catch {
        // Best-effort remote cleanup
      }

      await service.from("upload_sessions").update({ status: "expired" }).eq("id", sess.id);
      if (sess.storage_object_id) {
        await service
          .from("storage_objects")
          .update({ status: "deleted" })
          .eq("id", sess.storage_object_id);
      }
      cleanedSessions += 1;
    }

    for (const obj of orphanedObjects || []) {
      try {
        await deleteStorageObject(obj.object_key);
      } catch {
        // Object might not exist remotely if PUT never finished
      }
      await service.from("storage_objects").update({ status: "deleted" }).eq("id", obj.id);
      cleanedObjects += 1;
    }
  }

  await logAdminAudit({
    actorId: guard.auth.userId,
    action: "storage.cleanup",
    entityType: "storage_objects",
    metadata: { cleanedSessions, cleanedObjects },
  });

  return NextResponse.json({
    ok: true,
    cleanedSessions,
    cleanedObjects,
  });
}
