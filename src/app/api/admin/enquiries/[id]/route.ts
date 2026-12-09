import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { requireAdmin, logAdminAudit } from "@/lib/auth/guards";
import { createSupabaseServiceClient } from "@/lib/supabase/server";

const enquiryPatchSchema = z.object({
  status: z
    .enum([
      "new",
      "contacted",
      "in_discussion",
      "confirmed",
      "completed",
      "rejected",
      "archived",
    ])
    .optional(),
  internal_notes: z.string().max(4000).nullable().optional(),
});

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

  const parsed = enquiryPatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed" }, { status: 400 });
  }

  const service = createSupabaseServiceClient();
  if (!service) return NextResponse.json({ error: "Service unavailable" }, { status: 503 });

  const { error } = await service.from("booking_enquiries").update(parsed.data).eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  await logAdminAudit({
    actorId: guard.auth.userId,
    action: "enquiry.update",
    entityType: "booking_enquiries",
    entityId: id,
    metadata: parsed.data,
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

  await service.from("booking_enquiries").delete().eq("id", id);
  await logAdminAudit({
    actorId: guard.auth.userId,
    action: "enquiry.delete",
    entityType: "booking_enquiries",
    entityId: id,
  });

  return NextResponse.json({ ok: true });
}
