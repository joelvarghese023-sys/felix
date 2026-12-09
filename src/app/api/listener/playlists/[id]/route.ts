import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { requireAuthenticatedUser } from "@/lib/auth/guards";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const updatePlaylistSchema = z.object({
  title: z.string().trim().min(1).max(160).optional(),
  description: z.string().trim().max(2000).optional().nullable(),
  is_public: z.boolean().optional(),
  addTrackId: z.string().uuid().optional(),
  removeTrackId: z.string().uuid().optional(),
  orderedTrackIds: z.array(z.string().uuid()).optional(),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const guard = await requireAuthenticatedUser();
  if (!guard.ok) return guard.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = updatePlaylistSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ error: "Unavailable" }, { status: 503 });

  const { data: playlist } = await supabase
    .from("playlists")
    .select("id, owner_id")
    .eq("id", id)
    .maybeSingle();

  if (!playlist || (playlist.owner_id !== guard.auth.userId && guard.auth.role !== "admin")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (
    parsed.data.title !== undefined ||
    parsed.data.description !== undefined ||
    parsed.data.is_public !== undefined
  ) {
    await supabase
      .from("playlists")
      .update({
        ...(parsed.data.title !== undefined ? { title: parsed.data.title } : {}),
        ...(parsed.data.description !== undefined ? { description: parsed.data.description } : {}),
        ...(parsed.data.is_public !== undefined ? { is_public: parsed.data.is_public } : {}),
      })
      .eq("id", id);
  }

  if (parsed.data.addTrackId) {
    const { count } = await supabase
      .from("playlist_tracks")
      .select("id", { count: "exact", head: true })
      .eq("playlist_id", id);

    await supabase.from("playlist_tracks").upsert(
      {
        playlist_id: id,
        track_id: parsed.data.addTrackId,
        position: count || 0,
      },
      { onConflict: "playlist_id,track_id" }
    );
  }

  if (parsed.data.removeTrackId) {
    await supabase
      .from("playlist_tracks")
      .delete()
      .eq("playlist_id", id)
      .eq("track_id", parsed.data.removeTrackId);
  }

  if (parsed.data.orderedTrackIds) {
    await Promise.all(
      parsed.data.orderedTrackIds.map((trackId, index) =>
        supabase
          .from("playlist_tracks")
          .update({ position: index })
          .eq("playlist_id", id)
          .eq("track_id", trackId)
      )
    );
  }

  return NextResponse.json({ ok: true });
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const guard = await requireAuthenticatedUser();
  if (!guard.ok) return guard.response;

  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ error: "Unavailable" }, { status: 503 });

  const { data: playlist } = await supabase
    .from("playlists")
    .select("id, owner_id")
    .eq("id", id)
    .maybeSingle();

  if (!playlist || (playlist.owner_id !== guard.auth.userId && guard.auth.role !== "admin")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await supabase.from("playlists").delete().eq("id", id);
  return NextResponse.json({ ok: true });
}
