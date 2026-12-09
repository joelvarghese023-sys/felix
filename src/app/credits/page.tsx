import React from "react";
import type { Metadata } from "next";
import {
  getPublishedProductionCredits,
  getPublishedTracks,
  mapTrackToPlayable,
} from "@/lib/data/public";
import { CreditsClient } from "@/components/credits/credits-client";
import type { PlayableTrack } from "@/types/database";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Production Credits",
  description:
    "Verified music production, mixing, mastering, arrangement, scoring, and sound design credits by musicbyfelix.",
};

export default async function CreditsPage() {
  const [credits, publishedTracks] = await Promise.all([
    getPublishedProductionCredits(),
    getPublishedTracks(),
  ]);

  const linkedTracksById: Record<string, PlayableTrack> = {};
  for (const t of publishedTracks) {
    const playable = mapTrackToPlayable(t);
    if (playable) linkedTracksById[t.id] = playable;
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 pb-28 space-y-10">
      <div className="border-b border-[var(--border-subtle)] pb-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--accent-gold)]">
          Portfolio & Collaborations
        </p>
        <h1 className="mt-2 font-serif-editorial text-4xl font-medium sm:text-5xl">
          Production <span className="italic text-[var(--accent-gold)]">Credits</span>
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[var(--text-secondary)]">
          Selected records, background scores, mixes, masters, and collaborative releases.
        </p>
      </div>

      <CreditsClient credits={credits} linkedTracksById={linkedTracksById} />
    </div>
  );
}
