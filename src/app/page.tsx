import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  AudioWaveform,
  Disc3,
  Headphones,
} from "lucide-react";
import {
  FELIX_ARTISTIC_DIRECTION,
  FELIX_SELECTED_WORKS,
  getPublishedAlbums,
  getPublishedComparisons,
  getPublishedProductionCredits,
  getPublishedTracks,
  getSiteShellData,
  getVisibleServices,
  mapTrackToPlayable,
} from "@/lib/data/public";
import { TrackCard } from "@/components/music/track-card";
import { SelectedWorksColumns } from "@/components/music/selected-works-columns";
import { AudioComparisonPlayer } from "@/components/audio/comparison-player";
import { Badge } from "@/components/ui/primitives";
import type { PlayableTrack } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [shell, featuredTracksRaw, latestTracksRaw, featuredAlbums, credits, comparisons, services] =
    await Promise.all([
      getSiteShellData(),
      getPublishedTracks({ featuredOnly: true, limit: 4 }),
      getPublishedTracks({ sort: "newest", limit: 4 }),
      getPublishedAlbums({ featuredOnly: true, limit: 3 }),
      getPublishedProductionCredits({ featuredOnly: true, limit: 3 }),
      getPublishedComparisons({ featuredOnly: true }),
      getVisibleServices(),
    ]);

  const { settings, sections, socialLinks } = shell;
  const heroSec = sections["home:hero"];
  const statementSec = sections["home:editorial_statement"];
  const ctaSec = sections["home:booking_cta"];

  const featuredTracks = featuredTracksRaw
    .map(mapTrackToPlayable)
    .filter((t): t is PlayableTrack => Boolean(t));
  const latestTracks = latestTracksRaw
    .map(mapTrackToPlayable)
    .filter((t): t is PlayableTrack => Boolean(t));

  const visibility = settings.featured_section_visibility || {};

  return (
    <div className="pb-28">
      {/* 1. Airy Editorial Hero */}
      {visibility.hero !== false && (
        <section className="border-b border-[var(--border-subtle)] bg-[var(--bg-primary)]">
          <div className="mx-auto grid max-w-6xl grid-cols-1 gap-16 px-6 py-24 sm:px-8 lg:grid-cols-12 lg:items-center lg:py-36">
            <div className="lg:col-span-7 space-y-8">
              <p className="text-[11px] font-medium uppercase tracking-[0.24em] text-[var(--accent-gold)]">
                {heroSec?.subtitle || "ASPIRING MUSIC PRODUCER · KEYBOARDIST · MUSIC PROGRAMMER"}
              </p>

              <h1 className="font-serif-editorial text-5xl font-medium leading-[1.06] tracking-tight sm:text-6xl lg:text-7xl">
                <span className="gold-gradient-text">
                  {settings.tagline || heroSec?.title || "Music. Crafted with emotion."}
                </span>
              </h1>

              <p className="max-w-lg text-base leading-relaxed text-[var(--text-secondary)]">
                {settings.short_bio}
              </p>

              <div className="flex flex-wrap items-center gap-6 pt-2">
                <Link
                  href="/music"
                  className="inline-flex items-center gap-2.5 rounded-full bg-[#D4AF37] px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#0A0A0A] transition-colors hover:bg-[#E8D6AE]"
                >
                  <Headphones className="h-4 w-4" />
                  Listen to Music
                </Link>
                <Link
                  href="/about"
                  className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.16em] text-[var(--text-secondary)] transition-colors hover:text-[var(--accent-gold)]"
                >
                  Explore My Work
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="relative aspect-[4/5] w-full overflow-hidden rounded-3xl border border-[var(--border-gold)] bg-[#141414]">
                {settings.hero_image_url || settings.profile_image_url ? (
                  <img
                    src={settings.hero_image_url || settings.profile_image_url || ""}
                    alt={`${settings.artist_name} — ${settings.wordmark_text}`}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center bg-[radial-gradient(circle_at_50%_38%,rgba(212,175,55,0.14),transparent_62%)] p-10 text-center">
                    <div className="flex h-20 w-20 items-center justify-center rounded-2xl border border-[#D4AF37]/40 mb-6">
                      <AudioWaveform className="h-8 w-8 text-[#D4AF37]" />
                    </div>
                    <p className="font-serif-editorial text-3xl text-[#E8D6AE]">
                      {settings.artist_name}
                    </p>
                    <p className="mt-2 text-[11px] uppercase tracking-[0.2em] text-[#8C8678]">
                      {settings.location_label}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 2. Featured Music & Selected Projects */}
      {visibility.featuredTracks !== false && (
        <section className="mx-auto max-w-6xl px-6 py-24 sm:px-8 lg:py-28">
          <div className="mb-12 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[var(--accent-gold)]">
                Selected Works
              </p>
              <h2 className="mt-2 font-serif-editorial text-4xl font-medium sm:text-5xl">
                Featured <span className="italic text-[var(--accent-gold)]">Music</span>
              </h2>
            </div>
            <Link
              href="/music#explorations"
              className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.16em] text-[var(--text-secondary)] hover:text-[var(--accent-gold)]"
            >
              Full Catalogue &amp; Analysis
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {featuredTracks.length > 0 ? (
            <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {featuredTracks.map((track) => (
                <TrackCard
                  key={track.id}
                  track={track}
                  queue={featuredTracks}
                  sourceContext="home-featured"
                />
              ))}
            </div>
          ) : (
            <SelectedWorksColumns
              works={FELIX_SELECTED_WORKS}
              showAnalysis={false}
              compact={true}
              defaultView="columns"
            />
          )}
        </section>
      )}

      {/* 3. Artistic Direction & Philosophy */}
      <section className="border-y border-[var(--border-subtle)] bg-[var(--bg-subtle)] py-24 lg:py-28">
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-16 px-6 sm:px-8 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-5 space-y-5">
            <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[var(--accent-gold)]">
              {statementSec?.subtitle || "ARTISTIC DIRECTION"}
            </p>
            <h2 className="font-serif-editorial text-4xl font-medium leading-tight sm:text-5xl">
              {statementSec?.title || "Emotion Over Everything."}
            </h2>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
              {statementSec?.body_markdown || settings.production_philosophy}
            </p>
            <Link
              href={statementSec?.cta_href || "/about"}
              className="inline-flex items-center gap-2 pt-3 text-xs font-medium uppercase tracking-[0.16em] text-[var(--accent-gold)] hover:underline"
            >
              {statementSec?.cta_label || `About Felix`}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <ul className="lg:col-span-7 divide-y divide-[var(--border-subtle)] border-t border-[var(--border-subtle)]">
            {FELIX_ARTISTIC_DIRECTION.map((idea, idx) => (
              <li key={idea} className="flex items-baseline gap-6 py-5">
                <span className="font-mono text-xs text-[var(--accent-gold)]">
                  0{idx + 1}
                </span>
                <span className="font-serif-editorial text-2xl font-normal text-[var(--text-primary)]">
                  {idea}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* 4. Latest Releases & Featured Albums */}
      {(visibility.latestReleases !== false || visibility.featuredAlbums !== false) &&
        (latestTracks.length > 0 || featuredAlbums.length > 0) && (
          <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 space-y-16">
            {latestTracks.length > 0 && visibility.latestReleases !== false && (
              <div>
                <div className="mb-6 flex items-end justify-between border-b border-[var(--border-subtle)] pb-4">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--accent-gold)]">
                      Recent Additions
                    </p>
                    <h2 className="mt-1 font-serif-editorial text-3xl font-medium">
                      Latest Releases
                    </h2>
                  </div>
                  <Link
                    href="/music?sort=newest"
                    className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--text-secondary)] hover:text-[var(--accent-gold)]"
                  >
                    All Tracks →
                  </Link>
                </div>
                <div className="grid grid-cols-1 gap-3">
                  {latestTracks.map((t) => (
                    <TrackCard
                      key={t.id}
                      track={t}
                      queue={latestTracks}
                      view="list"
                      sourceContext="home-latest"
                    />
                  ))}
                </div>
              </div>
            )}

            {featuredAlbums.length > 0 && visibility.featuredAlbums !== false && (
              <div>
                <div className="mb-6 flex items-end justify-between border-b border-[var(--border-subtle)] pb-4">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--accent-gold)]">
                      Discography
                    </p>
                    <h2 className="mt-1 font-serif-editorial text-3xl font-medium">
                      Featured Albums &amp; EPs
                    </h2>
                  </div>
                  <Link
                    href="/releases"
                    className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--text-secondary)] hover:text-[var(--accent-gold)]"
                  >
                    Explore Releases →
                  </Link>
                </div>
                <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                  {featuredAlbums.map((album) => (
                    <Link
                      key={album.id}
                      href={`/releases/${album.slug}`}
                      className="editorial-card group block overflow-hidden"
                    >
                      <div className="aspect-square bg-[var(--bg-subtle)] overflow-hidden">
                        {album.cover_image_url ? (
                          <img
                            src={album.cover_image_url}
                            alt={album.title}
                            loading="lazy"
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center">
                            <Disc3 className="h-12 w-12 text-[#D4AF37]/40" />
                          </div>
                        )}
                      </div>
                      <div className="p-5">
                        <Badge variant="gold">{album.release_type}</Badge>
                        <h3 className="mt-2 font-serif-editorial text-2xl font-medium text-[var(--text-primary)] group-hover:text-[var(--accent-gold)]">
                          {album.title}
                        </h3>
                        <p className="mt-1 text-xs text-[var(--text-muted)]">
                          {album.genre || album.artist_name}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

      {/* 5. Before & After Studio Showcase (if published) */}
      {visibility.comparisons !== false && comparisons.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="mb-8 flex items-end justify-between border-b border-[var(--border-subtle)] pb-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--accent-gold)]">
                Sonic Translation
              </p>
              <h2 className="mt-1 font-serif-editorial text-3xl font-medium">
                Before &amp; After <span className="italic text-[var(--accent-gold)]">Comparison</span>
              </h2>
            </div>
            <Link
              href="/studio#comparisons"
              className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--text-secondary)] hover:text-[var(--accent-gold)]"
            >
              All Comparisons →
            </Link>
          </div>
          <AudioComparisonPlayer comparison={comparisons[0]!} />
        </section>
      )}

      {/* 6. Selected Production Credits */}
      {visibility.credits !== false && credits.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="mb-8 flex items-end justify-between border-b border-[var(--border-subtle)] pb-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--accent-gold)]">
                Discography &amp; Collaborations
              </p>
              <h2 className="mt-1 font-serif-editorial text-3xl font-medium">
                Selected Production Credits
              </h2>
            </div>
            <Link
              href="/credits"
              className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--text-secondary)] hover:text-[var(--accent-gold)]"
            >
              View All Credits →
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {credits.map((credit) => (
              <div key={credit.id} className="editorial-card p-6 space-y-3">
                <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                  <span>{credit.release_year || "Selected"}</span>
                  <span className="text-[var(--accent-gold)]">{credit.credit_roles.join(" · ")}</span>
                </div>
                <h3 className="font-serif-editorial text-2xl font-medium text-[var(--text-primary)]">
                  {credit.project_title}
                </h3>
                <p className="text-xs uppercase tracking-[0.14em] text-[var(--text-secondary)]">
                  {credit.artist_name}
                </p>
                {credit.description && (
                  <p className="text-sm text-[var(--text-secondary)] line-clamp-3">
                    {credit.description}
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 7. Services (Open Hairline Grid) */}
      {visibility.services !== false && (
        <section className="mx-auto max-w-6xl px-6 py-24 sm:px-8 lg:py-28">
          <div className="mb-14 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[var(--accent-gold)]">
                What I Do
              </p>
              <h2 className="mt-2 font-serif-editorial text-4xl font-medium sm:text-5xl">
                Production <span className="italic text-[var(--accent-gold)]">Services</span>
              </h2>
            </div>
            <Link
              href="/studio"
              className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.16em] text-[var(--text-secondary)] hover:text-[var(--accent-gold)]"
            >
              Setup &amp; Details
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-x-16 gap-y-12 md:grid-cols-2">
            {services.slice(0, 4).map((svc, idx) => (
              <div
                key={svc.id}
                className="border-t border-[var(--border-subtle)] pt-7 flex flex-col justify-between gap-5"
              >
                <div className="space-y-3">
                  <span className="font-mono text-[11px] text-[var(--text-muted)]">
                    0{idx + 1} · {svc.category}
                  </span>
                  <h3 className="font-serif-editorial text-3xl font-medium text-[var(--text-primary)]">
                    {svc.title}
                  </h3>
                  <p className="max-w-md text-sm leading-relaxed text-[var(--text-secondary)]">
                    {svc.short_summary}
                  </p>
                </div>
                <Link
                  href={`/contact?service=${encodeURIComponent(svc.title)}`}
                  className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.16em] text-[var(--accent-gold)] hover:underline"
                >
                  Enquire <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 8. Quiet Collaboration CTA */}
      {visibility.cta !== false && (
        <section className="border-t border-[var(--border-subtle)] bg-[var(--bg-subtle)] py-24 lg:py-32">
          <div className="mx-auto max-w-3xl px-6 text-center space-y-7 sm:px-8">
            <p className="text-[11px] font-medium uppercase tracking-[0.24em] text-[var(--accent-gold)]">
              {ctaSec?.subtitle || "COLLABORATIONS & INTERNSHIPS"}
            </p>
            <h2 className="font-serif-editorial text-4xl font-medium sm:text-6xl">
              {ctaSec?.title || "Let’s craft something meaningful."}
            </h2>
            <p className="mx-auto max-w-xl text-sm leading-relaxed text-[var(--text-secondary)]">
              {ctaSec?.body_markdown ||
                "Open to music production internships, collaborations, and studio opportunities."}
            </p>
            <div className="pt-2">
              <Link
                href="/contact"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#D4AF37] px-8 py-4 text-xs font-semibold uppercase tracking-[0.18em] text-[#0A0A0A] hover:bg-[#E8D6AE]"
              >
                Get in Touch
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="flex flex-wrap justify-center gap-6 pt-4">
              {socialLinks.slice(0, 3).map((s) => (
                <a
                  key={s.id}
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[11px] uppercase tracking-[0.16em] text-[var(--text-muted)] hover:text-[var(--accent-gold)]"
                >
                  {s.platform}
                </a>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
