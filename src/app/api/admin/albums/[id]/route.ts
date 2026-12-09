import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { requireAdmin, logAdminAudit } from "@/lib/auth/guards";
import { createSupabaseServiceClient } from "@/lib/supabase/server";
import { albumInputSchema } from "@/lib/validation/schemas";

const albumUpdateSchema = albumInputSchema.partial().extend({
  orderedTrackIds: z.array(z.string().uuid()).optional(),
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

  const parsed = albumUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed" }, { status: 400 });
  }

  const service = createSupabaseServiceClient();
  if (!service) return NextResponse.json({ error: "Service unavailable" }, { status: 503 });

  const { orderedTrackIds, ...albumFields } = parsed.data;

  if (Object.keys(albumFields).length > 0) {
    const { error } = await service.from("albums").update(albumFields).eq("id", id);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  }

  if (orderedTrackIds) {
    // Reassign tracks and positions to this album
    await service.from("tracks").update({ album_id: null }).eq("album_id", id);
    await service.from("album_tracks").delete().eq("album_id", id);

    await Promise.all(
      orderedTrackIds.map(async (trackId, idx) => {
        const trackNum = idx + 1;
        await service
          .from("tracks")
          .update({ album_id: id, track_order: trackNum })
          .eq("id", trackId);
        await service.from("album_tracks").insert({
          album_id: id,
          track_id: trackId,
          disc_number: 1,
          track_number: trackNum,
        });
      })
    );
  }

  await logAdminAudit({
    actorId: guard.auth.userId,
    action: "album.update",
    entityType: "albums",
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

  const { error } = await service.from("albums").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  await logAdminAudit({
    actorId: guard.auth.userId,
    action: "album.delete",
    entityType: "albums",
    entityId: id,
  });

  return NextResponse.json({ ok: true });
}
