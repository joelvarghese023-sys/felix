import React from "react";
import type { Metadata } from "next";
import {
  FELIX_SELECTED_WORKS,
  getPublishedTracks,
  mapTrackToPlayable,
} from "@/lib/data/public";
import { CatalogueClient } from "@/components/music/catalogue-client";
import { Badge } from "@/components/ui/primitives";
import type { PlayableTrack } from "@/types/database";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Music Catalogue & Selected Works",
  description:
    "Original productions, Malayalam covers, learning arrangements, and musical explorations by Felix Manoj (musicbyfelix).",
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

  const originalStudies = FELIX_SELECTED_WORKS.filter(
    (w) => w.category === "Original Production Study"
  );
  const coverArrangements = FELIX_SELECTED_WORKS.filter(
    (w) => w.category === "Cover / Arrangement"
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 pb-28 space-y-16">
      <div className="border-b border-[var(--border-subtle)] pb-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--accent-gold)]">
          Productions · Covers · Arrangements
        </p>
        <h1 className="mt-2 font-serif-editorial text-4xl font-medium sm:text-5xl">
          Music <span className="italic text-[var(--accent-gold)]">Catalogue</span>
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[var(--text-secondary)]">
          Stream published tracks directly with no account required, and explore Felix&apos;s selected Malayalam covers, arrangements, and original production studies below.
        </p>
      </div>

      <CatalogueClient
        tracks={tracks}
        trendingTracks={trendingTracks}
        featuredTracks={featuredTracks}
      />

      {/* Selected Works & Musical Explorations */}
      <section id="explorations" className="space-y-10 border-t border-[var(--border-subtle)] pt-14">
        <div className="space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--accent-gold)]">
            Learning Projects &amp; Studies
          </p>
          <h2 className="font-serif-editorial text-3xl font-medium sm:text-4xl">
            Selected Works &amp; <span className="italic text-[var(--accent-gold)]">Explorations</span>
          </h2>
          <p className="max-w-2xl text-sm text-[var(--text-secondary)]">
            Clearly separating original production experiments from Malayalam music covers and arrangement studies. Audio streams are added as masters are uploaded through the Studio Admin Dashboard.
          </p>
        </div>

        {/* Original Production Studies */}
        <div className="space-y-4">
          <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--accent-gold)]">
            Original Production Studies
          </h3>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {originalStudies.map((work) => (
              <article key={work.title} className="editorial-card border-[var(--border-gold)] p-6 space-y-3">
                <Badge variant="gold">{work.category}</Badge>
                <h4 className="font-serif-editorial text-2xl font-medium text-[var(--text-primary)]">
                  {work.title}
                </h4>
                <p className="text-[11px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
                  {work.style}
                </p>
                <p className="text-sm leading-relaxed text-[var(--text-secondary)]">{work.note}</p>
              </article>
            ))}
          </div>
        </div>

        {/* Malayalam Covers & Arrangements */}
        <div className="space-y-4">
          <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--text-secondary)]">
            Malayalam Covers &amp; Learning Arrangements
          </h3>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {coverArrangements.map((work) => (
              <article key={work.title} className="editorial-card p-6 space-y-3">
                <Badge>{work.category}</Badge>
                <h4 className="font-serif-editorial text-2xl font-medium text-[var(--text-primary)]">
                  {work.title}
                </h4>
                <p className="text-[11px] uppercase tracking-[0.14em] text-[var(--accent-gold)]">
                  {work.style}
                </p>
                <p className="text-sm leading-relaxed text-[var(--text-secondary)]">{work.note}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
