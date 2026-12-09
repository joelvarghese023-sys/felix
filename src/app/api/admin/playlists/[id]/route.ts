import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { requireAdmin, logAdminAudit } from "@/lib/auth/guards";
import { createSupabaseServiceClient } from "@/lib/supabase/server";
import { playlistInputSchema } from "@/lib/validation/schemas";

const adminPlaylistPatchSchema = playlistInputSchema.partial().extend({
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

  const parsed = adminPlaylistPatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed" }, { status: 400 });
  }

  const service = createSupabaseServiceClient();
  if (!service) return NextResponse.json({ error: "Service unavailable" }, { status: 503 });

  const { orderedTrackIds, ...fields } = parsed.data;
  if (Object.keys(fields).length > 0) {
    const { error } = await service.from("playlists").update(fields).eq("id", id);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  }

  if (orderedTrackIds) {
    await service.from("playlist_tracks").delete().eq("playlist_id", id);
    if (orderedTrackIds.length > 0) {
      await service.from("playlist_tracks").insert(
        orderedTrackIds.map((trackId, idx) => ({
          playlist_id: id,
          track_id: trackId,
          position: idx,
        }))
      );
    }
  }

  await logAdminAudit({
    actorId: guard.auth.userId,
    action: "playlist.update",
    entityType: "playlists",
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

  await service.from("playlists").delete().eq("id", id);
  await logAdminAudit({
    actorId: guard.auth.userId,
    action: "playlist.delete",
    entityType: "playlists",
    entityId: id,
  });

  return NextResponse.json({ ok: true });
}
