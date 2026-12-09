import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, Check, SlidersHorizontal } from "lucide-react";
import { getPublishedComparisons, getVisibleServices } from "@/lib/data/public";
import { AudioComparisonPlayer } from "@/components/audio/comparison-player";
import { Badge, EmptyState } from "@/components/ui/primitives";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Studio & Services",
  description:
    "Music production, mixing, mastering, background scoring, and interactive before-and-after audio comparisons by musicbyfelix.",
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
            Studio Capabilities
          </p>
          <h1 className="mt-2 font-serif-editorial text-4xl font-medium sm:text-5xl">
            Studio & <span className="italic text-[var(--accent-gold)]">Services</span>
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[var(--text-secondary)]">
            Bespoke music production, mixing & mastering, arrangement, and sound design built for emotional depth and translation.
          </p>
        </div>
        <Link
          href="/contact"
          className="inline-flex items-center gap-2 bg-[#D4AF37] px-6 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-[#0A0A0A] hover:bg-[#E8D6AE]"
        >
          Request Custom Quote <ArrowRight className="h-4 w-4" />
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
                {svc.show_price && svc.price_label ? svc.price_label : "Tailored to project scope"}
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

      {/* Before-and-After Mixing & Mastering Comparison Section */}
      <section id="comparisons" className="space-y-8 border-t border-[var(--border-subtle)] pt-14">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--accent-gold)]">
            Interactive A/B Showcase
          </p>
          <h2 className="mt-2 font-serif-editorial text-3xl font-medium sm:text-4xl">
            Before & After <span className="italic text-[var(--accent-gold)]">Mixing Comparison</span>
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-[var(--text-secondary)]">
            Switch instantaneously between raw unprocessed mixes and final mastered releases at synchronized playback positions, with optional loudness matching.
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
            title="A/B Mixing Showcases Coming Soon"
            description="When the studio uploads Before and After mix pairs in the Administrator Dashboard, you can audition them live here."
          />
        )}
      </section>
    </div>
  );
}
