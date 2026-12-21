import React from "react";
import type { Metadata } from "next";
import {
  FELIX_CONTACT,
  FELIX_PORTFOLIO_NOTE,
  FELIX_SELECTED_WORKS,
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
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 pb-28 space-y-16">
      <div className="border-b border-[var(--border-subtle)] pb-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--accent-gold)]">
          Productions · Programming · Arrangements
        </p>
        <h1 className="mt-2 font-serif-editorial text-4xl font-medium sm:text-5xl">
          Music <span className="italic text-[var(--accent-gold)]">Catalogue</span>
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[var(--text-secondary)]">
          Stream published tracks directly with no account required, and explore Felix Manoj&apos;s five chronological Malayalam instrumental re-production projects in Columns or Table view below.
        </p>
      </div>

      <CatalogueClient
        tracks={tracks}
        trendingTracks={trendingTracks}
        featuredTracks={featuredTracks}
      />

      {/* Selected Production Projects (Chronological Multi-Column View) */}
      <section id="explorations" className="space-y-8 border-t border-[var(--border-subtle)] pt-14">
        <div className="space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--accent-gold)]">
            01 – 05 · Chronological Progression
          </p>
          <h2 className="font-serif-editorial text-3xl font-medium sm:text-4xl">
            Selected Production <span className="italic text-[var(--accent-gold)]">Projects</span>
          </h2>
          <p className="max-w-2xl text-sm text-[var(--text-secondary)]">
            Interactive waveforms, persistent playback, and measured FFmpeg loudness &amp; spectral telemetry for uploaded audio previews. Toggle between multi-column cards and structured table columns.
          </p>
        </div>

        <SelectedWorksColumns
          works={FELIX_SELECTED_WORKS}
          portfolioNote={FELIX_PORTFOLIO_NOTE}
          driveUrl={FELIX_CONTACT.portfolioDriveUrl}
          showAnalysis={true}
          defaultView="columns"
        />
      </section>
    </div>
  );
}
