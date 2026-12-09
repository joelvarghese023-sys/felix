import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  getPublishedTrackBySlug,
  getPublishedTracks,
  mapTrackToPlayable,
} from "@/lib/data/public";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { TrackDetailClient } from "@/components/music/track-detail-client";
import { getPublicEnv } from "@/lib/env";
import type { PlayableTrack } from "@/types/database";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const track = await getPublishedTrackBySlug(slug);
  if (!track) return { title: "Track Not Found" };

  return {
    title: `${track.title} — ${track.artist_name}`,
    description:
      track.description?.slice(0, 155) ||
      `Listen to ${track.title} produced by ${track.producer || "musicbyfelix"}.`,
    openGraph: {
      title: `${track.title} — ${track.artist_name}`,
      description: track.description?.slice(0, 155) || undefined,
      type: "music.song",
      ...(track.artwork_url ? { images: [{ url: track.artwork_url }] } : {}),
    },
  };
}

export default async function TrackDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const track = await getPublishedTrackBySlug(slug);
  if (!track) notFound();

  const playable = mapTrackToPlayable(track);

  const [allPublished, supabase] = await Promise.all([
    getPublishedTracks({ limit: 8 }),
    createSupabaseServerClient(),
  ]);

  const relatedTracks = allPublished
    .filter((t) => t.id !== track.id)
    .slice(0, 4)
    .map(mapTrackToPlayable)
    .filter((t): t is PlayableTrack => Boolean(t));

  let collaborators: Array<{ id: string; role: string; credit_note: string | null; name: string }> =
    [];
  if (supabase) {
    const { data: creditRows } = await supabase
      .from("track_credits")
      .select("id, role, credit_note, collaborator:collaborators(name)")
      .eq("track_id", track.id);

    collaborators = (creditRows || []).map((r) => {
      const col = Array.isArray(r.collaborator) ? r.collaborator[0] : r.collaborator;
      return {
        id: r.id,
        role: r.role,
        credit_note: r.credit_note,
        name: col?.name || "Collaborator",
      };
    });
  }

  const { appUrl } = getPublicEnv();
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "MusicRecording",
    name: track.title,
    byArtist: {
      "@type": "MusicGroup",
      name: track.artist_name,
    },
    url: `${appUrl}/tracks/${track.slug}`,
    duration: `PT${Math.round(track.duration_seconds)}S`,
    ...(track.primary_genre ? { genre: track.primary_genre } : {}),
    ...(track.release_date ? { datePublished: track.release_date } : {}),
    ...(track.isrc ? { isrcCode: track.isrc } : {}),
    ...(track.album
      ? {
          inAlbum: {
            "@type": "MusicAlbum",
            name: track.album.title,
          },
        }
      : {}),
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 pb-28">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <TrackDetailClient
        track={track}
        playable={playable}
        relatedTracks={relatedTracks}
        collaborators={collaborators}
      />
    </div>
  );
}
