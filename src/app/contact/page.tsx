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
    <div className="mx-auto max-w-6xl px-6 py-20 sm:px-8 pb-32">
      <div className="grid grid-cols-1 gap-16 lg:grid-cols-12">
        <div className="lg:col-span-5 space-y-8">
          <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[var(--accent-gold)]">
            Internships &amp; Collaborations
          </p>
          <h1 className="font-serif-editorial text-5xl font-medium sm:text-6xl">
            Let’s Create <span className="italic text-[var(--accent-gold)]">Together</span>
          </h1>
          <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
            Open to music production internships, studio opportunities, and collaborations with music directors, composers, production houses, and independent artists — share your brief or opportunity below.
          </p>

          <dl className="divide-y divide-[var(--border-subtle)] border-t border-[var(--border-subtle)] text-sm">
            <div className="flex items-start gap-3.5 py-4">
              <Mail className="h-4 w-4 text-[var(--accent-gold)] mt-1" />
              <div>
                <dt className="text-[10px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
                  Studio Email
                </dt>
                <dd className="mt-0.5">
                  <a
                    href={`mailto:${settings.contact_email}`}
                    className="text-[var(--text-primary)] hover:text-[var(--accent-gold)]"
                  >
                    {settings.contact_email}
                  </a>
                </dd>
              </div>
            </div>
            <div className="flex items-start gap-3.5 py-4">
              <Phone className="h-4 w-4 text-[var(--accent-gold)] mt-1" />
              <div>
                <dt className="text-[10px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
                  Phone
                </dt>
                <dd className="mt-0.5">
                  <a
                    href={`tel:${FELIX_CONTACT.phone}`}
                    className="text-[var(--text-primary)] hover:text-[var(--accent-gold)]"
                  >
                    {FELIX_CONTACT.phone}
                  </a>
                </dd>
              </div>
            </div>
            <div className="flex items-start gap-3.5 py-4">
              <MapPin className="h-4 w-4 text-[var(--accent-gold)] mt-1" />
              <div>
                <dt className="text-[10px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
                  Location
                </dt>
                <dd className="mt-0.5 text-[var(--text-primary)]">{settings.location_label}</dd>
              </div>
            </div>
            <div className="flex items-start gap-3.5 py-4">
              <Clock className="h-4 w-4 text-[var(--accent-gold)] mt-1" />
              <div>
                <dt className="text-[10px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
                  Availability
                </dt>
                <dd className="mt-0.5 text-[var(--text-primary)]">{settings.availability_label}</dd>
              </div>
            </div>
            <div className="flex items-start gap-3.5 py-4">
              <ExternalLink className="h-4 w-4 text-[var(--accent-gold)] mt-1" />
              <div>
                <dt className="text-[10px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
                  Full Audio Portfolio
                </dt>
                <dd className="mt-0.5">
                  <a
                    href={FELIX_CONTACT.portfolioDriveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[var(--accent-gold)] hover:underline"
                  >
                    Google Drive Portfolio
                  </a>
                </dd>
              </div>
            </div>
          </dl>
        </div>

        <div className="lg:col-span-7">
          <BookingForm services={services} initialService={service} />
        </div>
      </div>
    </div>
  );
}
