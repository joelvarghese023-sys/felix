import { NextResponse, type NextRequest } from "next/server";
import { requireAdmin, logAdminAudit } from "@/lib/auth/guards";
import { createSupabaseServiceClient } from "@/lib/supabase/server";
import { comparisonInputSchema } from "@/lib/validation/schemas";
import { slugify } from "@/lib/utils";

export async function GET() {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  const service = createSupabaseServiceClient();
  if (!service) return NextResponse.json({ error: "Service unavailable" }, { status: 503 });

  const { data, error } = await service
    .from("audio_comparisons")
    .select("*")
    .order("display_order", { ascending: true });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ comparisons: data || [] });
}

export async function POST(request: NextRequest) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const raw = body as Record<string, unknown>;
  const parsed = comparisonInputSchema.safeParse({
    ...raw,
    slug: raw.slug ? String(raw.slug) : `${slugify(String(raw.title || "mix-comparison"))}-${crypto.randomUUID().slice(0, 4)}`,
  });

  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed", issues: parsed.error.flatten() }, { status: 400 });
  }

  const service = createSupabaseServiceClient();
  if (!service) return NextResponse.json({ error: "Service unavailable" }, { status: 503 });

  if (parsed.data.status === "published" && (!parsed.data.before_asset_id || !parsed.data.after_asset_id)) {
    return NextResponse.json(
      { error: "Both Before and After audio assets are required before publishing a comparison." },
      { status: 400 }
    );
  }

  const { data, error } = await service.from("audio_comparisons").insert(parsed.data).select("*").single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  await logAdminAudit({
    actorId: guard.auth.userId,
    action: "comparison.create",
    entityType: "audio_comparisons",
    entityId: data.id,
  });

  return NextResponse.json({ comparison: data }, { status: 201 });
}
