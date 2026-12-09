import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { Award, Disc3, ArrowRight } from "lucide-react";
import { getSiteShellData } from "@/lib/data/public";
import { getPublicEnv } from "@/lib/env";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "About",
  description:
    "Biography, musical background, production philosophy, and studio ethos of musicbyfelix.",
};

export default async function AboutPage() {
  const { settings, socialLinks } = await getSiteShellData();
  const { appUrl } = getPublicEnv();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: settings.artist_name,
    alternateName: settings.wordmark_text,
    description: settings.short_bio,
    url: `${appUrl}/about`,
    sameAs: socialLinks.map((s) => s.url),
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 pb-28 space-y-16">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Intro Split */}
      <section className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center border-b border-[var(--border-subtle)] pb-14">
        <div className="lg:col-span-5">
          <div className="aspect-[4/5] overflow-hidden border border-[var(--border-gold)] bg-[#141414]">
            {settings.profile_image_url || settings.hero_image_url ? (
              <img
                src={settings.profile_image_url || settings.hero_image_url || ""}
                alt={settings.artist_name}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center p-8 text-center">
                <Disc3 className="h-14 w-14 text-[#D4AF37]/40 mb-4" />
                <p className="font-serif-editorial text-2xl text-[#E8D6AE]">
                  {settings.wordmark_text}
                </p>
                <p className="mt-2 text-xs text-[#8C8678]">
                  [Placeholder Studio Portrait — Update in /admin/content]
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-7 space-y-6">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--accent-gold)]">
            About the Producer
          </p>
          <h1 className="font-serif-editorial text-4xl font-medium sm:text-6xl">
            {settings.artist_name} <span className="italic text-[var(--accent-gold)]">· {settings.wordmark_text}</span>
          </h1>
          <p className="text-base leading-relaxed text-[var(--text-secondary)] whitespace-pre-line">
            {settings.full_bio}
          </p>

          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/music"
              className="bg-[#D4AF37] px-6 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-[#0A0A0A] hover:bg-[#E8D6AE]"
            >
              Listen to Catalogue
            </Link>
            <Link
              href="/contact"
              className="inline-flex items-center gap-2 border border-[var(--border-gold)] px-6 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--text-primary)] hover:bg-[#D4AF37]/10"
            >
              Start a Project <ArrowRight className="h-4 w-4 text-[var(--accent-gold)]" />
            </Link>
          </div>
        </div>
      </section>

      {/* Editorial Grid: Background, Philosophy, Genres, Experience */}
      <section className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="editorial-card p-7 space-y-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--accent-gold)]">
            01 · Musical Background
          </p>
          <h2 className="font-serif-editorial text-2xl font-medium">Foundations & Craft</h2>
          <p className="text-sm leading-relaxed text-[var(--text-secondary)] whitespace-pre-line">
            {settings.musical_background}
          </p>
        </div>

        <div className="editorial-card p-7 space-y-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--accent-gold)]">
            02 · Production Philosophy
          </p>
          <h2 className="font-serif-editorial text-2xl font-medium">Intention & Restraint</h2>
          <p className="text-sm leading-relaxed text-[var(--text-secondary)] whitespace-pre-line">
            {settings.production_philosophy}
          </p>
        </div>

        <div className="editorial-card p-7 space-y-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--accent-gold)]">
            03 · Genres & Influences
          </p>
          <h2 className="font-serif-editorial text-2xl font-medium">Sonic Palette</h2>
          <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
            {settings.genres_influences}
          </p>
        </div>

        <div className="editorial-card p-7 space-y-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--accent-gold)]">
            04 · Professional Experience
          </p>
          <h2 className="font-serif-editorial text-2xl font-medium">Studio Background</h2>
          <p className="text-sm leading-relaxed text-[var(--text-secondary)] whitespace-pre-line">
            {settings.experience_summary}
          </p>
        </div>
      </section>

      {/* Achievements (only when real items entered by admin) */}
      {settings.achievements && settings.achievements.length > 0 && (
        <section className="space-y-6">
          <h2 className="font-serif-editorial text-3xl font-medium">Selected Milestones</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {settings.achievements.map((item, idx) => (
              <div key={idx} className="editorial-card p-5 flex items-start gap-3">
                <Award className="h-5 w-5 text-[var(--accent-gold)] shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium text-sm text-[var(--text-primary)]">{item.title}</p>
                  {item.subtitle && (
                    <p className="text-xs text-[var(--text-secondary)] mt-0.5">{item.subtitle}</p>
                  )}
                  {item.year && (
                    <p className="text-[11px] font-mono text-[var(--text-muted)] mt-1">{item.year}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Studio Photos Gallery (when uploaded) */}
      {settings.studio_photos && settings.studio_photos.length > 0 && (
        <section className="space-y-6">
          <h2 className="font-serif-editorial text-3xl font-medium">Inside the Studio</h2>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {settings.studio_photos.map((photo, idx) => (
              <figure key={idx} className="editorial-card overflow-hidden">
                <img
                  src={photo.url}
                  alt={photo.caption || `Studio photograph ${idx + 1}`}
                  loading="lazy"
                  className="aspect-video w-full object-cover"
                />
                {photo.caption && (
                  <figcaption className="px-4 py-3 text-xs text-[var(--text-secondary)]">
                    {photo.caption}
                  </figcaption>
                )}
              </figure>
            ))}
          </div>
        </section>
      )}

      {/* Social Media Profiles */}
      <section className="border-t border-[var(--border-subtle)] pt-10 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-serif-editorial text-2xl font-medium">Connect Across Platforms</h2>
          <p className="text-xs text-[var(--text-muted)]">{settings.location_label}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          {socialLinks.map((soc) => (
            <a
              key={soc.id}
              href={soc.url}
              target="_blank"
              rel="noopener noreferrer"
              className="border border-[var(--border-gold)] px-4 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--accent-gold)] hover:bg-[#D4AF37]/10"
            >
              {soc.label}
            </a>
          ))}
        </div>
      </section>
    </div>
  );
}
