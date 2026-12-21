import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, Check, Cpu, SlidersHorizontal } from "lucide-react";
import {
  FELIX_STUDIO_SETUP,
  getPublishedComparisons,
  getVisibleServices,
} from "@/lib/data/public";
import { AudioComparisonPlayer } from "@/components/audio/comparison-player";
import { Badge, EmptyState } from "@/components/ui/primitives";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Studio & Services",
  description:
    "Film music production, music programming, piano performance, audio production workflows, and production setup of Felix Manoj (musicbyfelix).",
};

export default async function StudioServicesPage() {
  const [services, comparisons] = await Promise.all([
    getVisibleServices(),
    getPublishedComparisons(),
  ]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 pb-28 space-y-20">
      <div className="border-b border-[var(--border-subtle)] pb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--accent-gold)]">
            Setup &amp; Specialisations
          </p>
          <h1 className="mt-2 font-serif-editorial text-4xl font-medium sm:text-5xl">
            Studio &amp; <span className="italic text-[var(--accent-gold)]">Services</span>
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[var(--text-secondary)]">
            Film music production, MIDI programming, piano performance, and DAW workflows built around musical storytelling and emotion.
          </p>
        </div>
        <Link
          href="/contact"
          className="inline-flex items-center gap-2 rounded-full bg-[#D4AF37] px-6 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-[#0A0A0A] hover:bg-[#E8D6AE]"
        >
          Discuss a Collaboration <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {/* Services Grid */}
      <section className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {services.map((svc) => (
          <article key={svc.id} className="editorial-card flex flex-col justify-between p-7">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <Badge variant="gold">{svc.category}</Badge>
                {svc.turnaround_estimate && (
                  <span className="text-xs font-mono text-[var(--text-muted)]">
                    {svc.turnaround_estimate}
                  </span>
                )}
              </div>

              <h2 className="font-serif-editorial text-3xl font-medium">{svc.title}</h2>
              <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                {svc.description}
              </p>

              {svc.deliverables && svc.deliverables.length > 0 && (
                <ul className="space-y-2 pt-2">
                  {svc.deliverables.map((d, i) => (
                    <li key={i} className="flex items-start gap-2.5 text-xs text-[var(--text-secondary)]">
                      <Check className="h-4 w-4 text-[var(--accent-gold)] shrink-0" />
                      <span>{d}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="mt-6 flex items-center justify-between border-t border-[var(--border-subtle)] pt-4">
              <span className="text-xs font-medium text-[var(--text-primary)]">
                {svc.show_price && svc.price_label ? svc.price_label : "Open for collaborations & projects"}
              </span>
              <Link
                href={`/contact?service=${encodeURIComponent(svc.title)}`}
                className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--accent-gold)] hover:underline"
              >
                Enquire <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </article>
        ))}
      </section>

      {/* Software & Equipment Setup */}
      <section className="space-y-8 border-t border-[var(--border-subtle)] pt-14">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--accent-gold)]">
              Current Production Rig
            </p>
            <h2 className="mt-2 font-serif-editorial text-3xl font-medium sm:text-4xl">
              Software &amp; <span className="italic text-[var(--accent-gold)]">Equipment</span>
            </h2>
          </div>
          <Cpu className="h-6 w-6 text-[var(--accent-gold)] hidden sm:block" />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FELIX_STUDIO_SETUP.map((gear) => (
            <div key={gear.category} className="editorial-card p-5 space-y-1.5">
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--accent-gold)]">
                {gear.category}
              </p>
              <p className="text-sm font-medium text-[var(--text-primary)]">{gear.item}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Before-and-After Audio Comparison Section */}
      <section id="comparisons" className="space-y-8 border-t border-[var(--border-subtle)] pt-14">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--accent-gold)]">
            Interactive A/B Showcase
          </p>
          <h2 className="mt-2 font-serif-editorial text-3xl font-medium sm:text-4xl">
            Before &amp; After <span className="italic text-[var(--accent-gold)]">Audio Comparison</span>
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-[var(--text-secondary)]">
            Switch instantaneously between raw drafts and polished mixes at synchronized playback positions, with optional loudness matching.
          </p>
        </div>

        {comparisons.length > 0 ? (
          <div className="space-y-8">
            {comparisons.map((comp) => (
              <AudioComparisonPlayer key={comp.id} comparison={comp} />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={<SlidersHorizontal className="h-6 w-6" />}
            title="A/B Audio Showcases Coming Soon"
            description="When Before and After mix pairs are uploaded via the Administrator Dashboard, you can audition them live here."
          />
        )}
      </section>
    </div>
  );
}
