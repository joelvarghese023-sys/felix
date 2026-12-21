import React from "react";
import type { Metadata } from "next";
import { Mail, MapPin, Clock, Phone, ExternalLink } from "lucide-react";
import { FELIX_CONTACT, getSiteShellData, getVisibleServices } from "@/lib/data/public";
import { BookingForm } from "@/components/contact/booking-form";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Booking & Contact",
  description:
    "Submit a production, mixing, mastering, or background scoring enquiry to musicbyfelix.",
};

export default async function ContactPage({
  searchParams,
}: {
  searchParams: Promise<{ service?: string }>;
}) {
  const { service } = await searchParams;
  const [{ settings }, services] = await Promise.all([
    getSiteShellData(),
    getVisibleServices(),
  ]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 pb-28">
      <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
        <div className="lg:col-span-5 space-y-6">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--accent-gold)]">
            Professional Enquiries &amp; Collaborations
          </p>
          <h1 className="font-serif-editorial text-4xl font-medium sm:text-5xl">
            Let’s Create <span className="italic text-[var(--accent-gold)]">Together</span>
          </h1>
          <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
            Open to music production internships, studio opportunities, and collaborations with music directors, composers, production houses, and independent artists — share your brief or opportunity below.
          </p>

          <div className="space-y-4 border-t border-[var(--border-subtle)] pt-6 text-sm">
            <div className="flex items-start gap-3">
              <Mail className="h-4 w-4 text-[var(--accent-gold)] mt-1" />
              <div>
                <p className="text-[11px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
                  Studio Email
                </p>
                <a
                  href={`mailto:${settings.contact_email}`}
                  className="text-[var(--text-primary)] hover:text-[var(--accent-gold)]"
                >
                  {settings.contact_email}
                </a>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Phone className="h-4 w-4 text-[var(--accent-gold)] mt-1" />
              <div>
                <p className="text-[11px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
                  Phone
                </p>
                <a
                  href={`tel:${FELIX_CONTACT.phone}`}
                  className="text-[var(--text-primary)] hover:text-[var(--accent-gold)]"
                >
                  {FELIX_CONTACT.phone}
                </a>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <MapPin className="h-4 w-4 text-[var(--accent-gold)] mt-1" />
              <div>
                <p className="text-[11px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
                  Location
                </p>
                <p className="text-[var(--text-primary)]">{settings.location_label}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Clock className="h-4 w-4 text-[var(--accent-gold)] mt-1" />
              <div>
                <p className="text-[11px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
                  Availability
                </p>
                <p className="text-[var(--text-primary)]">{settings.availability_label}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <ExternalLink className="h-4 w-4 text-[var(--accent-gold)] mt-1" />
              <div>
                <p className="text-[11px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
                  Full Audio Portfolio
                </p>
                <a
                  href={FELIX_CONTACT.portfolioDriveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[var(--accent-gold)] hover:underline"
                >
                  Google Drive Portfolio
                </a>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          <BookingForm services={services} initialService={service} />
        </div>
      </div>
    </div>
  );
}
