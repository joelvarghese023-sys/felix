import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { Award, Disc3, ArrowRight, ExternalLink, Mail, MapPin, Phone } from "lucide-react";
import {
  FELIX_AREAS_OF_INTEREST,
  FELIX_ARTISTIC_DIRECTION,
  FELIX_CAREER_OBJECTIVE,
  FELIX_CONTACT,
  FELIX_IDENTITY_FACTS,
  FELIX_MUSICAL_EXPERIENCE,
  FELIX_SKILLS,
  getSiteShellData,
} from "@/lib/data/public";
import { getPublicEnv } from "@/lib/env";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "About Felix Manoj",
  description:
    "Felix Manoj — aspiring music producer, keyboardist, and music programmer based in Mumbai, Maharashtra. Master's in Music Production from MMI (August 2026).",
};

export default async function AboutPage() {
  const { settings, socialLinks } = await getSiteShellData();
  const { appUrl } = getPublicEnv();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: settings.artist_name,
    alternateName: settings.wordmark_text,
    jobTitle: "Aspiring Music Producer, Keyboardist, Music Programmer",
    alumniOf: "Mumbai Music Institute (MMI)",
    email: `mailto:${FELIX_CONTACT.email}`,
    address: {
      "@type": "PostalAddress",
      addressLocality: "Mumbai",
      addressRegion: "Maharashtra",
      addressCountry: "IN",
    },
    description: settings.short_bio,
    url: `${appUrl}/about`,
    sameAs: socialLinks.map((s) => s.url),
  };

  return (
    <div className="mx-auto max-w-6xl px-6 py-20 sm:px-8 pb-32 space-y-24">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Intro Split */}
      <section className="grid grid-cols-1 gap-16 lg:grid-cols-12 lg:items-center border-b border-[var(--border-subtle)] pb-20">
        <div className="lg:col-span-5">
          <div className="aspect-[4/5] overflow-hidden rounded-3xl border border-[var(--border-gold)] bg-[#141414]">
            {settings.profile_image_url || settings.hero_image_url ? (
              <img
                src={settings.profile_image_url || settings.hero_image_url || ""}
                alt={settings.artist_name}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center p-10 text-center">
                <Disc3 className="h-14 w-14 text-[#D4AF37]/40 mb-5" />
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

        <div className="lg:col-span-7 space-y-8">
          <p className="text-[11px] font-medium uppercase tracking-[0.24em] text-[var(--accent-gold)]">
            About the Producer
          </p>
          <h1 className="font-serif-editorial text-5xl font-medium sm:text-6xl">
            Felix <span className="italic text-[var(--accent-gold)]">· {settings.wordmark_text}</span>
          </h1>
          <p className="text-base leading-relaxed text-[var(--text-secondary)] whitespace-pre-line">
            {settings.full_bio}
          </p>

          {/* Quiet Contact Row */}
          <div className="flex flex-wrap items-center gap-x-8 gap-y-3 border-t border-[var(--border-subtle)] pt-6 text-xs text-[var(--text-secondary)]">
            <a href={`tel:${FELIX_CONTACT.phone}`} className="inline-flex items-center gap-2 hover:text-[var(--accent-gold)]">
              <Phone className="h-3.5 w-3.5 text-[var(--accent-gold)]" />
              {FELIX_CONTACT.phone}
            </a>
            <a href={`mailto:${FELIX_CONTACT.email}`} className="inline-flex items-center gap-2 hover:text-[var(--accent-gold)]">
              <Mail className="h-3.5 w-3.5 text-[var(--accent-gold)]" />
              {FELIX_CONTACT.email}
            </a>
            <span className="inline-flex items-center gap-2">
              <MapPin className="h-3.5 w-3.5 text-[var(--accent-gold)]" />
              {FELIX_CONTACT.location}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-5 pt-1">
            <Link
              href="/music"
              className="rounded-full bg-[#D4AF37] px-7 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-[#0A0A0A] hover:bg-[#E8D6AE]"
            >
              Listen to Music
            </Link>
            <a
              href={FELIX_CONTACT.portfolioDriveUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.16em] text-[var(--accent-gold)] hover:underline"
            >
              Google Drive Portfolio <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <Link
              href="/contact"
              className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.16em] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              Contact <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* Experience & Education (Airy Two-Column Spread) */}
      <section className="grid grid-cols-1 gap-16 md:grid-cols-2">
        <div className="space-y-6">
          <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-[var(--accent-gold)]">
            01 · Musical Experience
          </p>
          <h2 className="font-serif-editorial text-3xl font-medium">From Keyboard to Production</h2>
          <div className="divide-y divide-[var(--border-subtle)] border-t border-[var(--border-subtle)]">
            {FELIX_MUSICAL_EXPERIENCE.map((item) => (
              <div key={item.title} className="py-5 space-y-2">
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">{item.title}</h3>
                <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                  {item.summary}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-6">
          <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-[var(--accent-gold)]">
            02 · Philosophy &amp; Education
          </p>
          <h2 className="font-serif-editorial text-3xl font-medium">Emotion Over Everything</h2>
          <p className="text-sm leading-relaxed text-[var(--text-secondary)] whitespace-pre-line">
            {settings.production_philosophy}
          </p>
          <div className="border-t border-[var(--border-subtle)] pt-6 space-y-1.5">
            <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-[var(--accent-gold)]">
              Education
            </p>
            <p className="text-sm font-medium text-[var(--text-primary)]">
              Master&apos;s in Music Production — Mumbai Music Institute (MMI)
            </p>
            <p className="text-xs text-[var(--text-muted)]">Completed: August 2026</p>
            <p className="pt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
              Training in music production, Logic Pro, MIDI &amp; programming, arrangement, recording, and mixing &amp; mastering fundamentals.
            </p>
          </div>
        </div>
      </section>

      {/* Core Skills & Areas of Interest (Open Hairline Lists) */}
      <section className="grid grid-cols-1 gap-16 lg:grid-cols-2 border-t border-[var(--border-subtle)] pt-20">
        <div className="space-y-6">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-[var(--accent-gold)]">
              03 · Technical Toolkit
            </p>
            <h2 className="mt-2 font-serif-editorial text-3xl font-medium">Core Skills</h2>
          </div>
          <ul className="divide-y divide-[var(--border-subtle)] border-t border-[var(--border-subtle)]">
            {FELIX_SKILLS.map((skill, idx) => (
              <li key={skill} className="flex items-baseline gap-5 py-3.5 text-sm">
                <span className="font-mono text-[11px] text-[var(--text-muted)]">
                  {String(idx + 1).padStart(2, "0")}
                </span>
                <span className="text-[var(--text-primary)]">{skill}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-6">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-[var(--accent-gold)]">
              04 · Genres &amp; Focus
            </p>
            <h2 className="mt-2 font-serif-editorial text-3xl font-medium">Areas of Interest</h2>
          </div>
          <ul className="divide-y divide-[var(--border-subtle)] border-t border-[var(--border-subtle)]">
            {FELIX_AREAS_OF_INTEREST.map((area, idx) => (
              <li key={area} className="flex items-baseline gap-5 py-3.5 text-sm">
                <span className="font-mono text-[11px] text-[var(--text-muted)]">
                  {String(idx + 1).padStart(2, "0")}
                </span>
                <span className="text-[var(--text-primary)]">{area}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Professional Identity Snapshot (Open Hairline DL) */}
      <section className="space-y-8 border-t border-[var(--border-subtle)] pt-20">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-[var(--accent-gold)]">
            Profile Snapshot
          </p>
          <h2 className="mt-2 font-serif-editorial text-3xl font-medium">Professional Identity</h2>
        </div>

        <dl className="grid grid-cols-1 gap-x-12 gap-y-0 sm:grid-cols-2 lg:grid-cols-3 border-t border-[var(--border-subtle)]">
          {FELIX_IDENTITY_FACTS.map((fact) => (
            <div key={fact.label} className="border-b border-[var(--border-subtle)] py-5">
              <dt className="text-[10px] font-medium uppercase tracking-[0.18em] text-[var(--text-muted)]">
                {fact.label}
              </dt>
              <dd className="mt-1.5 text-sm text-[var(--text-primary)]">{fact.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Artistic Direction & Career Objective */}
      <section className="grid grid-cols-1 gap-16 md:grid-cols-2 border-t border-[var(--border-subtle)] pt-20">
        <div className="space-y-6">
          <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-[var(--accent-gold)]">
            05 · Artistic Direction
          </p>
          <h2 className="font-serif-editorial text-3xl font-medium">Sonic Focus</h2>
          <ul className="divide-y divide-[var(--border-subtle)] border-t border-[var(--border-subtle)]">
            {FELIX_ARTISTIC_DIRECTION.map((item, idx) => (
              <li key={item} className="flex items-baseline gap-5 py-3.5 text-sm text-[var(--text-secondary)]">
                <span className="font-mono text-xs text-[var(--accent-gold)]">
                  0{idx + 1}
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-5">
          <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-[var(--accent-gold)]">
            06 · Career Objective
          </p>
          <h2 className="font-serif-editorial text-3xl font-medium">Internship &amp; Growth</h2>
          <p className="text-sm leading-relaxed text-[var(--text-secondary)] whitespace-pre-line">
            {FELIX_CAREER_OBJECTIVE}
          </p>
          <p className="pt-2 text-xs text-[var(--accent-gold)] uppercase tracking-[0.16em]">
            {settings.location_label} · MMI Aug 2026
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
              className="rounded-full border border-[var(--border-gold)] px-4 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--accent-gold)] hover:bg-[#D4AF37]/10"
            >
              {soc.label}
            </a>
          ))}
        </div>
      </section>
    </div>
  );
}
