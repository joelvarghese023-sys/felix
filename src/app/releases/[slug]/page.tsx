import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublishedAlbumBySlug, mapTrackToPlayable } from "@/lib/data/public";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getCurrentUserWithRole } from "@/lib/auth/guards";
import { AlbumDetailClient } from "@/components/music/album-detail-client";
import { getPublicEnv } from "@/lib/env";
import type { PlayableTrack } from "@/types/database";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const album = await getPublishedAlbumBySlug(slug);
  if (!album) return { title: "Release Not Found" };
  return {
    title: `${album.title} (${album.release_type.toUpperCase()})`,
    description: album.description?.slice(0, 155) || `${album.title} by ${album.artist_name}`,
    openGraph: {
      title: album.title,
      type: "music.album",
      ...(album.cover_image_url ? { images: [{ url: album.cover_image_url }] } : {}),
    },
  };
}

export default async function AlbumDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const album = await getPublishedAlbumBySlug(slug);
  if (!album) notFound();

  const playableTracks = (album.tracks || [])
    .map(mapTrackToPlayable)
    .filter((t): t is PlayableTrack => Boolean(t));

  let initialFavourited = false;
  const auth = await getCurrentUserWithRole();
  if (auth) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { data } = await supabase
        .from("favourite_albums")
        .select("album_id")
        .eq("user_id", auth.userId)
        .eq("album_id", album.id)
        .maybeSingle();
      initialFavourited = Boolean(data);
    }
  }

  const { appUrl } = getPublicEnv();
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "MusicAlbum",
    name: album.title,
    albumProductionType: album.release_type,
    byArtist: { "@type": "MusicGroup", name: album.artist_name },
    url: `${appUrl}/releases/${album.slug}`,
    numTracks: playableTracks.length,
    ...(album.release_date ? { datePublished: album.release_date } : {}),
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 pb-28">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <AlbumDetailClient
        album={album}
        tracks={playableTracks}
        initialFavourited={initialFavourited}
      />
    </div>
  );
}
