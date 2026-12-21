import React from "react";
import Link from "next/link";
import { WifiOff } from "lucide-react";

export default function OfflinePage() {
  return (
    <div className="mx-auto flex min-h-[65vh] max-w-lg flex-col items-center justify-center px-4 text-center space-y-4">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#D4AF37]/40 text-[#D4AF37]">
        <WifiOff className="h-6 w-6" />
      </div>
      <h1 className="font-serif-editorial text-3xl font-medium">You Are Offline</h1>
      <p className="text-sm text-[var(--text-secondary)]">
        Audio streaming requires an active network connection. Reconnect to continue streaming musicbyfelix.
      </p>
      <Link
        href="/"
        className="rounded-full border border-[var(--border-gold)] px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--accent-gold)]"
      >
        Retry Homepage
      </Link>
    </div>
  );
}
