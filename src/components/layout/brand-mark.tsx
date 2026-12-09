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
          className="h-8 w-8 object-contain"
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
            x="1"
            y="1"
            width="34"
            height="34"
            stroke="#D4AF37"
            strokeOpacity="0.65"
            strokeWidth="1.2"
          />
          {/* Refined geometric MF monogram + subtle acoustic soundbar */}
          <path
            d="M8 25V11L14.5 20L21 11V25"
            stroke="#D4AF37"
            strokeWidth="1.6"
            strokeLinecap="square"
            strokeLinejoin="miter"
          />
          <path
            d="M24 25V11H30M24 17.5H28.5"
            stroke="#E8D6AE"
            strokeWidth="1.6"
            strokeLinecap="square"
          />
        </svg>
      )}
      <span className="font-serif-editorial text-lg font-medium tracking-[0.22em] lowercase text-[var(--text-primary)]">
        {wordmark}
      </span>
    </span>
  );
}
