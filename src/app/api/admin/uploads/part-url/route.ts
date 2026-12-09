import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/guards";
import { createSupabaseServiceClient } from "@/lib/supabase/server";
import { signUploadPartUrl } from "@/lib/storage/s3";

const partSchema = z.object({
  sessionId: z.string().uuid(),
  partNumber: z.number().int().min(1).max(10000),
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

  const parsed = partSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid part request" }, { status: 400 });
  }

  const service = createSupabaseServiceClient();
  if (!service) return NextResponse.json({ error: "Service unavailable" }, { status: 503 });

  const { data: session } = await service
    .from("upload_sessions")
    .select("id, upload_mode, multipart_upload_id, status, storage_objects(object_key)")
    .eq("id", parsed.data.sessionId)
    .maybeSingle();

  const storageObj = Array.isArray(session?.storage_objects)
    ? session?.storage_objects[0]
    : session?.storage_objects;

  if (
    !session ||
    session.upload_mode !== "multipart" ||
    !session.multipart_upload_id ||
    !storageObj?.object_key ||
    session.status === "aborted" ||
    session.status === "completed"
  ) {
    return NextResponse.json({ error: "Upload session not active for multipart parts" }, { status: 400 });
  }

  const partUrl = await signUploadPartUrl({
    objectKey: storageObj.object_key,
    uploadId: session.multipart_upload_id,
    partNumber: parsed.data.partNumber,
    expiresSeconds: 900,
  });

  await service
    .from("upload_sessions")
    .update({ status: "uploading" })
    .eq("id", session.id);

  return NextResponse.json({ partUrl, partNumber: parsed.data.partNumber });
}
