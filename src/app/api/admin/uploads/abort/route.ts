import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { requireAdmin, logAdminAudit } from "@/lib/auth/guards";
import { createSupabaseServiceClient } from "@/lib/supabase/server";
import { abortMultipartUpload, deleteStorageObject } from "@/lib/storage/s3";

const abortSchema = z.object({
  sessionId: z.string().uuid(),
});

export async function POST(request: NextRequest) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = abortSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid sessionId" }, { status: 400 });
  }

  const service = createSupabaseServiceClient();
  if (!service) return NextResponse.json({ error: "Service unavailable" }, { status: 503 });

  const { data: session } = await service
    .from("upload_sessions")
    .select("id, upload_mode, multipart_upload_id, storage_object_id, storage_objects(object_key)")
    .eq("id", parsed.data.sessionId)
    .maybeSingle();

  if (!session) {
    return NextResponse.json({ error: "Session not found" }, { status: 404 });
  }

  const storageObj = Array.isArray(session.storage_objects)
    ? session.storage_objects[0]
    : session.storage_objects;

  try {
    if (storageObj?.object_key) {
      if (session.upload_mode === "multipart" && session.multipart_upload_id) {
        await abortMultipartUpload({
          objectKey: storageObj.object_key,
          uploadId: session.multipart_upload_id,
        });
      } else {
        await deleteStorageObject(storageObj.object_key);
      }
    }
  } catch {
    // Continue marking session aborted so cleanup job can retry deletion
  }

  await service
    .from("upload_sessions")
    .update({ status: "aborted", error_message: "Cancelled by administrator" })
    .eq("id", session.id);

  if (session.storage_object_id) {
    await service
      .from("storage_objects")
      .update({ status: "deleted" })
      .eq("id", session.storage_object_id);
  }

  await logAdminAudit({
    actorId: guard.auth.userId,
    action: "upload.abort",
    entityType: "upload_sessions",
    entityId: session.id,
  });

  return NextResponse.json({ ok: true });
}
