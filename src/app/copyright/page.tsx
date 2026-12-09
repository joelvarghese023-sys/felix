import React from "react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Copyright Notice",
  description: "Copyright and licensing information for recordings and compositions on musicbyfelix.",
};

export default function CopyrightPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8 pb-28 space-y-6">
      <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--accent-gold)]">
        Intellectual Property
      </p>
      <h1 className="font-serif-editorial text-4xl font-medium">Copyright Notice</h1>
      <div className="space-y-4 text-sm leading-relaxed text-[var(--text-secondary)]">
        <p>
          All original sound recordings, compositions, arrangements, stems, mixing demonstrations, artwork, and written materials published on musicbyfelix are protected under applicable international copyright laws.
        </p>
        <p>
          Original lossless studio masters remain privately stored and are never licensed for unauthorized download. For sync licensing, stem clearances, or commercial usage requests, please use the Studio Booking & Contact page.
        </p>
      </div>
    </div>
  );
}
