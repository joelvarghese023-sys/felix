import React from "react";
import { notFound } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { mapTrackToPlayable } from "@/lib/data/public";
import { PlaylistDetailClient } from "@/components/music/playlist-detail-client";
import type { PlayableTrack, Playlist, Track } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function PlaylistDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supabase = await createSupabaseServerClient();
  if (!supabase) notFound();

  const { data: playlist } = await supabase
    .from("playlists")
    .select(
      `
      *,
      playlist_tracks(
        position,
        track:tracks(
          *,
          album:albums(id, slug, title, cover_image_url),
          audio_assets(id, asset_kind, mime_type, duration_seconds, waveform_peaks, is_primary)
        )
      )
    `
    )
    .eq("slug", slug)
    .maybeSingle();

  if (!playlist) notFound();

  const rows = ((playlist.playlist_tracks as Array<{ position: number; track: Track | null }>) || [])
    .sort((a, b) => a.position - b.position)
    .map((r) => r.track)
    .filter((t): t is Track => Boolean(t && t.status === "published"));

  const playable = rows
    .map(mapTrackToPlayable)
    .filter((t): t is PlayableTrack => Boolean(t));

  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 pb-28">
      <PlaylistDetailClient playlist={playlist as Playlist} tracks={playable} />
    </div>
  );
}
