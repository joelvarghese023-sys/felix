import { NextResponse, type NextRequest } from "next/server";
import { requireAdmin, logAdminAudit } from "@/lib/auth/guards";
import { createSupabaseServiceClient } from "@/lib/supabase/server";
import { comparisonInputSchema } from "@/lib/validation/schemas";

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

  const parsed = comparisonInputSchema.partial().safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed" }, { status: 400 });
  }

  const service = createSupabaseServiceClient();
  if (!service) return NextResponse.json({ error: "Service unavailable" }, { status: 503 });

  if (parsed.data.status === "published") {
    const { data: current } = await service
      .from("audio_comparisons")
      .select("before_asset_id, after_asset_id")
      .eq("id", id)
      .maybeSingle();
    const beforeId = parsed.data.before_asset_id ?? current?.before_asset_id;
    const afterId = parsed.data.after_asset_id ?? current?.after_asset_id;
    if (!beforeId || !afterId) {
      return NextResponse.json(
        { error: "Both Before and After audio assets must be uploaded before publishing." },
        { status: 400 }
      );
    }
  }

  const { error } = await service.from("audio_comparisons").update(parsed.data).eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  await logAdminAudit({
    actorId: guard.auth.userId,
    action: "comparison.update",
    entityType: "audio_comparisons",
    entityId: id,
  });

  return NextResponse.json({ ok: true });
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

  await service.from("audio_comparisons").delete().eq("id", id);
  await logAdminAudit({
    actorId: guard.auth.userId,
    action: "comparison.delete",
    entityType: "audio_comparisons",
    entityId: id,
  });

  return NextResponse.json({ ok: true });
}
