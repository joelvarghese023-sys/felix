import React from "react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Use",
  description: "Terms of use governing streaming and booking services on musicbyfelix.",
};

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8 pb-28 space-y-6">
      <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--accent-gold)]">
        Legal
      </p>
      <h1 className="font-serif-editorial text-4xl font-medium">Terms of Use</h1>
      <div className="space-y-4 text-sm leading-relaxed text-[var(--text-secondary)]">
        <p>
          By accessing musicbyfelix, you agree to use this platform strictly for authorized personal streaming, portfolio evaluation, and legitimate studio service enquiries.
        </p>
        <p>
          Audio streams are provided for listening only. Automated scraping, redistribution, unauthorized commercial synchronization, or circumvention of access controls is prohibited.
        </p>
        <p>
          Submitting a booking enquiry does not establish a binding production agreement until project scope, licensing terms, and deliverables are confirmed in writing.
        </p>
      </div>
    </div>
  );
}
