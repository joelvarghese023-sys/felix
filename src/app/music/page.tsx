import React from "react";
import type { Metadata } from "next";
import {
  FELIX_CONTACT,
  FELIX_PORTFOLIO_NOTE,
  getAllSelectedWorks,
  getPublishedTracks,
  mapTrackToPlayable,
} from "@/lib/data/public";
import { CatalogueClient } from "@/components/music/catalogue-client";
import { SelectedWorksColumns } from "@/components/music/selected-works-columns";
import type { PlayableTrack } from "@/types/database";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Music Catalogue & Selected Works",
  description:
    "Chronological Malayalam instrumental re-production projects, waveform playback, and FFmpeg acoustic analysis by Felix Manoj (musicbyfelix).",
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
    <div className="mx-auto max-w-6xl px-6 py-20 sm:px-8 pb-32 space-y-24">
      <div className="space-y-4">
        <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[var(--accent-gold)]">
          Productions · Programming · Arrangements
        </p>
        <h1 className="font-serif-editorial text-5xl font-medium sm:text-6xl">
          Music <span className="italic text-[var(--accent-gold)]">Catalogue</span>
        </h1>
        <p className="max-w-xl text-sm leading-relaxed text-[var(--text-secondary)]">
          Listen through Felix Manoj&apos;s five chronological Malayalam production projects directly — no account required.
        </p>
      </div>

      {/* Selected Production Projects Front-and-Center */}
      <section id="explorations" className="space-y-10">
        <div className="space-y-2">
          <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[var(--accent-gold)]">
            01 – 05 · Chronological Progression
          </p>
          <h2 className="font-serif-editorial text-4xl font-medium sm:text-5xl">
            Selected Production <span className="italic text-[var(--accent-gold)]">Projects</span>
          </h2>
        </div>

        <SelectedWorksColumns
          works={getAllSelectedWorks()}
          portfolioNote={FELIX_PORTFOLIO_NOTE}
          driveUrl={FELIX_CONTACT.portfolioDriveUrl}
          showAnalysis={true}
          compact={false}
          defaultView="columns"
        />
      </section>

      {/* Official Released Catalogue & Search/Filter */}
      <section className="space-y-10 border-t border-[var(--border-subtle)] pt-20">
        <div className="space-y-2">
          <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[var(--accent-gold)]">
            Published Library
          </p>
          <h2 className="font-serif-editorial text-3xl font-medium sm:text-4xl">
            Official <span className="italic text-[var(--accent-gold)]">Releases</span>
          </h2>
        </div>

        <CatalogueClient
          tracks={tracks}
          trendingTracks={trendingTracks}
          featuredTracks={featuredTracks}
        />
      </section>
    </div>
  );
}
