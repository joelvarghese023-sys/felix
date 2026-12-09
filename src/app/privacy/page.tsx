import React from "react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "Privacy practices and data protection policy for musicbyfelix.",
};

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8 pb-28 space-y-6">
      <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--accent-gold)]">
        Legal & Data Governance
      </p>
      <h1 className="font-serif-editorial text-4xl font-medium">Privacy Policy</h1>
      <div className="space-y-4 text-sm leading-relaxed text-[var(--text-secondary)]">
        <p>
          musicbyfelix collects only the minimum data necessary to operate audio streaming, listener personal collections, and studio booking communications.
        </p>
        <h2 className="font-serif-editorial text-2xl text-[var(--text-primary)] pt-2">
          1. Information Collected
        </h2>
        <p>
          Public visitors can stream published music without creating an account. Playback analytics record anonymized session duration and qualified stream counts without invasive browser fingerprinting.
        </p>
        <p>
          Registered listeners provide an email address, display name, saved favourites, personal playlists, and listening history. Booking enquiry submitters provide contact details and project descriptions solely for project communication.
        </p>
        <h2 className="font-serif-editorial text-2xl text-[var(--text-primary)] pt-2">
          2. Data Access, Export & Account Deletion
        </h2>
        <p>
          Registered listeners may export all personal account data in JSON format or permanently delete their account and associated data directly from the Listener Account page at any time.
        </p>
      </div>
    </div>
  );
}
