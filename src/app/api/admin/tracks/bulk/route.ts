import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { requireAdmin, logAdminAudit } from "@/lib/auth/guards";
import { createSupabaseServiceClient } from "@/lib/supabase/server";

const bulkSchema = z.object({
  trackIds: z.array(z.string().uuid()).min(1).max(100),
  action: z.enum(["publish", "unpublish", "archive"]),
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

  const parsed = bulkSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid bulk operation payload" }, { status: 400 });
  }

  const service = createSupabaseServiceClient();
  if (!service) return NextResponse.json({ error: "Service unavailable" }, { status: 503 });

  const { trackIds, action } = parsed.data;

  if (action === "publish") {
    const { data: readyAssets } = await service
      .from("audio_assets")
      .select("track_id")
      .in("track_id", trackIds)
      .eq("asset_kind", "streaming");

    const eligibleIds = Array.from(new Set((readyAssets || []).map((a) => a.track_id))).filter(
      (id): id is string => Boolean(id)
    );
    const skippedCount = trackIds.length - eligibleIds.length;

    if (eligibleIds.length > 0) {
      await service.from("tracks").update({ status: "published" }).in("id", eligibleIds);
    }

    await logAdminAudit({
      actorId: guard.auth.userId,
      action: "track.bulk_publish",
      entityType: "tracks",
      metadata: { requested: trackIds.length, published: eligibleIds.length, skippedCount },
    });

    return NextResponse.json({
      ok: true,
      updatedCount: eligibleIds.length,
      skippedCount,
      reason:
        skippedCount > 0
          ? `${skippedCount} track(s) skipped because they lack a processed streaming audio asset.`
          : null,
    });
  }

  const targetStatus = action === "unpublish" ? "draft" : "archived";
  const { error } = await service
    .from("tracks")
    .update({ status: targetStatus })
    .in("id", trackIds);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  await logAdminAudit({
    actorId: guard.auth.userId,
    action: `track.bulk_${action}`,
    entityType: "tracks",
    metadata: { count: trackIds.length },
  });

  return NextResponse.json({ ok: true, updatedCount: trackIds.length, skippedCount: 0 });
}
