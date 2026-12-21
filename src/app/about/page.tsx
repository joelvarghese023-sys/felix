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
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 pb-28 space-y-16">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Intro Split */}
      <section className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center border-b border-[var(--border-subtle)] pb-14">
        <div className="lg:col-span-5">
          <div className="aspect-[4/5] overflow-hidden rounded-3xl border border-[var(--border-gold)] bg-[#141414]">
            {settings.profile_image_url || settings.hero_image_url ? (
              <img
                src={settings.profile_image_url || settings.hero_image_url || ""}
                alt={settings.artist_name}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center p-8 text-center">
                <Disc3 className="h-14 w-14 text-[#D4AF37]/40 mb-4" />
                <p className="font-serif-editorial text-3xl text-[#E8D6AE]">
                  {settings.artist_name}
                </p>
                <p className="mt-2 text-[11px] uppercase tracking-[0.18em] text-[#D4AF37]">
                  Aspiring Producer · Keyboardist · Programmer
                </p>
                <p className="mt-3 text-xs text-[#8C8678]">{settings.location_label}</p>
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-7 space-y-6">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--accent-gold)]">
            About the Producer
          </p>
          <h1 className="font-serif-editorial text-4xl font-medium sm:text-6xl">
            Felix <span className="italic text-[var(--accent-gold)]">· {settings.wordmark_text}</span>
          </h1>
          <p className="text-base leading-relaxed text-[var(--text-secondary)] whitespace-pre-line">
            {settings.full_bio}
          </p>

          {/* Direct Contact Strip */}
          <div className="grid grid-cols-1 gap-3 border-y border-[var(--border-subtle)] py-4 text-xs sm:grid-cols-3">
            <a
              href={`tel:${FELIX_CONTACT.phone}`}
              className="flex items-center gap-2 text-[var(--text-secondary)] hover:text-[var(--accent-gold)]"
            >
              <Phone className="h-3.5 w-3.5 text-[var(--accent-gold)]" />
              {FELIX_CONTACT.phone}
            </a>
            <a
              href={`mailto:${FELIX_CONTACT.email}`}
              className="flex items-center gap-2 text-[var(--text-secondary)] hover:text-[var(--accent-gold)] truncate"
            >
              <Mail className="h-3.5 w-3.5 shrink-0 text-[var(--accent-gold)]" />
              <span className="truncate">{FELIX_CONTACT.email}</span>
            </a>
            <span className="flex items-center gap-2 text-[var(--text-secondary)]">
              <MapPin className="h-3.5 w-3.5 text-[var(--accent-gold)]" />
              {FELIX_CONTACT.location}
            </span>
          </div>

          <div className="flex flex-wrap gap-3 pt-1">
            <Link
              href="/music"
              className="rounded-full bg-[#D4AF37] px-6 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-[#0A0A0A] hover:bg-[#E8D6AE]"
            >
              Listen to Music
            </Link>
            <Link
              href="/contact"
              className="inline-flex items-center gap-2 rounded-full border border-[var(--border-gold)] px-6 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--text-primary)] hover:bg-[#D4AF37]/10"
            >
              Connect &amp; Collaborate <ArrowRight className="h-4 w-4 text-[var(--accent-gold)]" />
            </Link>
            <a
              href={FELIX_CONTACT.portfolioDriveUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] px-5 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--accent-gold)] hover:border-[var(--border-gold)]"
            >
              Google Drive Portfolio <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </section>

      {/* Two Primary Information Cards Underneath Biography */}
      <section className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="editorial-card p-7 space-y-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--accent-gold)]">
            01 · Musical Experience
          </p>
          <h2 className="font-serif-editorial text-2xl font-medium">From Keyboard to Production</h2>
          <div className="space-y-4">
            {FELIX_MUSICAL_EXPERIENCE.map((item) => (
              <div key={item.title} className="space-y-1">
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">{item.title}</h3>
                <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                  {item.summary}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="editorial-card p-7 space-y-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--accent-gold)]">
            02 · Production Philosophy
          </p>
          <h2 className="font-serif-editorial text-2xl font-medium">Emotion Over Everything</h2>
          <p className="text-sm leading-relaxed text-[var(--text-secondary)] whitespace-pre-line">
            {settings.production_philosophy}
          </p>
          <div className="border-t border-[var(--border-subtle)] pt-4 space-y-1">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--accent-gold)]">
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

      {/* Core Skills & Areas of Interest Columns */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="editorial-card p-7 space-y-5">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--accent-gold)]">
              03 · Technical Toolkit
            </p>
            <h2 className="mt-1 font-serif-editorial text-2xl font-medium">Core Skills</h2>
          </div>
          <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 text-sm text-[var(--text-secondary)]">
            {FELIX_SKILLS.map((skill, idx) => (
              <li
                key={skill}
                className="flex items-start gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 py-2.5"
              >
                <span className="font-mono text-[11px] text-[var(--accent-gold)] mt-0.5">
                  {String(idx + 1).padStart(2, "0")}
                </span>
                <span className="text-xs leading-snug text-[var(--text-primary)]">{skill}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="editorial-card p-7 space-y-5">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--accent-gold)]">
              04 · Genres &amp; Focus
            </p>
            <h2 className="mt-1 font-serif-editorial text-2xl font-medium">Areas of Interest</h2>
          </div>
          <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 text-sm text-[var(--text-secondary)]">
            {FELIX_AREAS_OF_INTEREST.map((area, idx) => (
              <li
                key={area}
                className="flex items-start gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 py-2.5"
              >
                <span className="font-mono text-[11px] text-[var(--accent-gold)] mt-0.5">
                  {String(idx + 1).padStart(2, "0")}
                </span>
                <span className="text-xs leading-snug text-[var(--text-primary)]">{area}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Professional Identity Snapshot */}
      <section className="space-y-6">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--accent-gold)]">
            Profile Snapshot
          </p>
          <h2 className="mt-1 font-serif-editorial text-3xl font-medium">Professional Identity</h2>
        </div>

        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FELIX_IDENTITY_FACTS.map((fact) => (
            <div key={fact.label} className="editorial-card p-4">
              <dt className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--text-muted)]">
                {fact.label}
              </dt>
              <dd className="mt-1.5 text-sm font-medium text-[var(--text-primary)]">{fact.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Artistic Direction & Career Objective */}
      <section className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="editorial-card p-7 space-y-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--accent-gold)]">
            05 · Artistic Direction
          </p>
          <h2 className="font-serif-editorial text-2xl font-medium">Sonic Focus</h2>
          <ul className="space-y-2.5 text-sm text-[var(--text-secondary)]">
            {FELIX_ARTISTIC_DIRECTION.map((item, idx) => (
              <li key={item} className="flex items-start gap-3">
                <span className="font-mono text-xs text-[var(--accent-gold)] mt-0.5">
                  0{idx + 1}
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="editorial-card p-7 space-y-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--accent-gold)]">
            06 · Career Objective
          </p>
          <h2 className="font-serif-editorial text-2xl font-medium">Internship &amp; Growth</h2>
          <p className="text-sm leading-relaxed text-[var(--text-secondary)] whitespace-pre-line">
            {FELIX_CAREER_OBJECTIVE}
          </p>
          <p className="pt-2 text-xs text-[var(--accent-gold)] uppercase tracking-[0.14em]">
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
