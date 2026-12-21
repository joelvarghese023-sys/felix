import React from "react";
import { cn } from "@/lib/utils";

export function BrandMark({
  wordmark = "musicbyfelix",
  logoUrl,
  className,
}: {
  wordmark?: string;
  logoUrl?: string | null;
  className?: string;
}) {
  return (
    <span className={cn("inline-flex items-center gap-3 select-none", className)}>
      {logoUrl ? (
        <img
          src={logoUrl}
          alt={wordmark}
          className="h-8 w-8 rounded-lg object-contain"
        />
      ) : (
        <svg
          width="32"
          height="32"
          viewBox="0 0 36 36"
          fill="none"
          aria-hidden="true"
          className="shrink-0"
        >
          <rect
            x="1.5"
            y="1.5"
            width="33"
            height="33"
            rx="9"
            stroke="var(--accent-gold)"
            strokeOpacity="0.55"
            strokeWidth="1.25"
          />
          {/* Rounded geometric MF monogram */}
          <path
            d="M8.5 24.5V11.5L14.5 19.5L20.5 11.5V24.5"
            stroke="var(--accent-gold)"
            strokeWidth="1.65"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M23.5 24.5V11.5H28.5M23.5 17.5H27.5"
            stroke="var(--text-primary)"
            strokeWidth="1.65"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )}
      <span className="font-serif-editorial text-lg font-medium tracking-[0.22em] lowercase text-[var(--text-primary)]">
        {wordmark}
      </span>
    </span>
  );
}
