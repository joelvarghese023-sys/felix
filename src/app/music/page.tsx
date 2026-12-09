import React from "react";
import type { Metadata } from "next";
import { getPublishedTracks, mapTrackToPlayable } from "@/lib/data/public";
import { CatalogueClient } from "@/components/music/catalogue-client";
import type { PlayableTrack } from "@/types/database";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Music Catalogue",
  description:
    "Discover and stream original productions, instrumentals, and releases by musicbyfelix.",
};

export default async function MusicCataloguePage() {
  const [allRaw, popularRaw] = await Promise.all([
    getPublishedTracks({ sort: "newest" }),
    getPublishedTracks({ sort: "popular", limit: 6 }),
  ]);

  const tracks = allRaw
    .map(mapTrackToPlayable)
    .filter((t): t is PlayableTrack => Boolean(t));

  const trendingTracks = popularRaw
    .filter((t) => t.play_count > 0)
    .map(mapTrackToPlayable)
    .filter((t): t is PlayableTrack => Boolean(t));

  const featuredTracks = allRaw
    .filter((t) => t.is_featured)
    .map(mapTrackToPlayable)
    .filter((t): t is PlayableTrack => Boolean(t));

  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 pb-28">
      <div className="mb-10 border-b border-[var(--border-subtle)] pb-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--accent-gold)]">
          Streaming Archive
        </p>
        <h1 className="mt-2 font-serif-editorial text-4xl font-medium sm:text-5xl">
          Music <span className="italic text-[var(--accent-gold)]">Catalogue</span>
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[var(--text-secondary)]">
          Stream every published composition, production release, and studio study directly in high-clarity audio — no account required.
        </p>
      </div>

      <CatalogueClient
        tracks={tracks}
        trendingTracks={trendingTracks}
        featuredTracks={featuredTracks}
      />
    </div>
  );
}
