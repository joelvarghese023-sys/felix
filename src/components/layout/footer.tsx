import React from "react";
import Link from "next/link";
import { BrandMark } from "@/components/layout/brand-mark";
import type { ArtistSettings, SocialLink } from "@/types/database";

export function Footer({
  settings,
  socialLinks,
}: {
  settings: ArtistSettings;
  socialLinks: SocialLink[];
}) {
  return (
    <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-subtle)] pb-28 pt-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="md:col-span-5 space-y-4">
            <BrandMark wordmark={settings.wordmark_text} logoUrl={settings.logo_url} />
            <p className="max-w-sm text-sm leading-relaxed text-[var(--text-secondary)]">
              {settings.footer_text || settings.tagline}
            </p>
            <p className="text-xs uppercase tracking-[0.16em] text-[var(--text-muted)]">
              {settings.location_label}
            </p>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h4 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--accent-gold)]">
              Explore
            </h4>
            <ul className="space-y-2 text-xs text-[var(--text-secondary)]">
              <li><Link href="/music" className="hover:text-[var(--text-primary)]">Music Catalogue</Link></li>
              <li><Link href="/releases" className="hover:text-[var(--text-primary)]">Albums & Releases</Link></li>
              <li><Link href="/playlists" className="hover:text-[var(--text-primary)]">Curated Playlists</Link></li>
              <li><Link href="/credits" className="hover:text-[var(--text-primary)]">Production Credits</Link></li>
              <li><Link href="/studio" className="hover:text-[var(--text-primary)]">Studio & Services</Link></li>
              <li><Link href="/about" className="hover:text-[var(--text-primary)]">About {settings.artist_name}</Link></li>
              <li><Link href="/contact" className="hover:text-[var(--text-primary)]">Book & Contact</Link></li>
            </ul>
          </div>

          <div className="md:col-span-4 space-y-3">
            <h4 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--accent-gold)]">
              Connect & Legal
            </h4>
            <div className="flex flex-wrap gap-3">
              {socialLinks.map((soc) => (
                <a
                  key={soc.id}
                  href={soc.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-full border border-[var(--border-subtle)] px-3.5 py-1.5 text-[11px] uppercase tracking-[0.12em] text-[var(--text-secondary)] hover:border-[#D4AF37] hover:text-[var(--accent-gold)]"
                >
                  {soc.platform}
                </a>
              ))}
            </div>
            <div className="pt-4 flex flex-wrap gap-4 text-[11px] uppercase tracking-[0.12em] text-[var(--text-muted)]">
              <Link href="/privacy" className="hover:text-[var(--text-primary)]">Privacy Policy</Link>
              <Link href="/terms" className="hover:text-[var(--text-primary)]">Terms of Use</Link>
              <Link href="/copyright" className="hover:text-[var(--text-primary)]">Copyright Notice</Link>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-[var(--border-subtle)] pt-6 text-xs text-[var(--text-muted)] sm:flex-row sm:items-center">
          <p>{settings.copyright_notice}</p>
          <p>Streaming-only platform · {settings.contact_email}</p>
        </div>
      </div>
    </footer>
  );
}
