import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { requireAuthenticatedUser } from "@/lib/auth/guards";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const toggleFavouriteSchema = z.object({
  type: z.enum(["track", "album"]),
  targetId: z.string().uuid(),
});

export async function GET() {
  const guard = await requireAuthenticatedUser();
  if (!guard.ok) return guard.response;

  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ error: "Unavailable" }, { status: 503 });

  const [{ data: favTracks }, { data: favAlbums }, { data: history }] = await Promise.all([
    supabase
      .from("favourites")
      .select("track_id, created_at, track:tracks(*, audio_assets(id, asset_kind, duration_seconds, waveform_peaks, is_primary))")
      .eq("user_id", guard.auth.userId)
      .order("created_at", { ascending: false }),
    supabase
      .from("favourite_albums")
      .select("album_id, created_at, album:albums(*)")
      .eq("user_id", guard.auth.userId)
      .order("created_at", { ascending: false }),
    supabase
      .from("listening_history")
      .select("track_id, last_position_seconds, played_seconds, play_count, last_played_at, track:tracks(*, audio_assets(id, asset_kind, duration_seconds, waveform_peaks, is_primary))")
      .eq("user_id", guard.auth.userId)
      .order("last_played_at", { ascending: false })
      .limit(30),
  ]);

  return NextResponse.json({
    favouriteTrackIds: (favTracks || []).map((r) => r.track_id),
    favouriteAlbumIds: (favAlbums || []).map((r) => r.album_id),
    favouriteTracks: favTracks || [],
    favouriteAlbums: favAlbums || [],
    recentlyPlayed: history || [],
  });
}

export async function POST(request: NextRequest) {
  const guard = await requireAuthenticatedUser();
  if (!guard.ok) return guard.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = toggleFavouriteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ error: "Unavailable" }, { status: 503 });

  const table = parsed.data.type === "track" ? "favourites" : "favourite_albums";
  const col = parsed.data.type === "track" ? "track_id" : "album_id";

  const { data: existing } = await supabase
    .from(table)
    .select(col)
    .eq("user_id", guard.auth.userId)
    .eq(col, parsed.data.targetId)
    .maybeSingle();

  if (existing) {
    await supabase
      .from(table)
      .delete()
      .eq("user_id", guard.auth.userId)
      .eq(col, parsed.data.targetId);
    return NextResponse.json({ favourited: false });
  }

  const { error } = await supabase.from(table).insert({
    user_id: guard.auth.userId,
    [col]: parsed.data.targetId,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ favourited: true });
}
