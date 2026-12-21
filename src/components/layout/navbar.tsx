"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Moon, Shield, Sun, User, X, ArrowRight } from "lucide-react";
import { BrandMark } from "@/components/layout/brand-mark";
import { useTheme } from "@/components/providers/theme-provider";
import { cn } from "@/lib/utils";
import type { AppRole } from "@/types/database";

const NAV_LINKS = [
  { href: "/music", label: "Music" },
  { href: "/releases", label: "Releases" },
  { href: "/playlists", label: "Playlists" },
  { href: "/credits", label: "Credits" },
  { href: "/studio", label: "Studio" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

export function Navbar({
  wordmark = "musicbyfelix",
  logoUrl,
  userRole,
}: {
  wordmark?: string;
  logoUrl?: string | null;
  userRole: AppRole | null;
}) {
  const pathname = usePathname();
  const { theme, toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="glass-surface sticky top-0 z-40 border-b border-[var(--border-subtle)]">
      <div className="mx-auto flex h-18 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link href="/" className="shrink-0" aria-label={`${wordmark} homepage`}>
          <BrandMark wordmark={wordmark} logoUrl={logoUrl} />
        </Link>

        {/* Desktop Nav */}
        <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-7">
          {NAV_LINKS.map((link) => {
            const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "relative py-1 text-[11px] font-semibold uppercase tracking-[0.18em] transition-colors",
                  active
                    ? "text-[var(--accent-gold)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                )}
              >
                {link.label}
                {active && (
                  <span className="absolute bottom-0 left-0 right-0 h-[1.5px] rounded-full bg-[#D4AF37]" />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] text-[var(--text-secondary)] transition-colors hover:border-[#D4AF37] hover:text-[var(--accent-gold)]"
          >
            {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          {userRole === "admin" ? (
            <Link
              href="/admin"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-[var(--border-gold)] px-3.5 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--accent-gold)] hover:bg-[#D4AF37]/10"
            >
              <Shield className="h-3.5 w-3.5" />
              Studio Admin
            </Link>
          ) : userRole === "listener" ? (
            <Link
              href="/account"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] px-3.5 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--text-primary)] hover:border-[#D4AF37]"
            >
              <User className="h-3.5 w-3.5" />
              Account
            </Link>
          ) : (
            <Link
              href="/login"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] px-3.5 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--text-secondary)] hover:border-[#D4AF37] hover:text-[var(--text-primary)]"
            >
              Sign In
            </Link>
          )}

          <Link
            href="/contact"
            className="hidden md:inline-flex items-center gap-2 rounded-full bg-[#D4AF37] px-4.5 py-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#0A0A0A] transition-colors hover:bg-[#E8D6AE]"
          >
            Get in Touch
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] text-[var(--text-primary)] lg:hidden"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="border-t border-[var(--border-subtle)] bg-[var(--bg-primary)] px-6 py-6 lg:hidden"
        >
          <div className="flex flex-col space-y-4">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "text-xs font-semibold uppercase tracking-[0.18em]",
                  pathname === link.href ? "text-[var(--accent-gold)]" : "text-[var(--text-primary)]"
                )}
              >
                {link.label}
              </Link>
            ))}
            <div className="border-t border-[var(--border-subtle)] pt-4 flex flex-col gap-3">
              {userRole === "admin" ? (
                <Link
                  href="/admin"
                  onClick={() => setMobileOpen(false)}
                  className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--accent-gold)]"
                >
                  Studio Admin Dashboard
                </Link>
              ) : userRole === "listener" ? (
                <Link
                  href="/account"
                  onClick={() => setMobileOpen(false)}
                  className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--text-primary)]"
                >
                  Listener Account
                </Link>
              ) : (
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--text-primary)]"
                >
                  Listener Sign In / Register
                </Link>
              )}
              <Link
                href="/contact"
                onClick={() => setMobileOpen(false)}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#D4AF37] px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#0A0A0A]"
              >
                Get in Touch
              </Link>
            </div>
          </div>
        </nav>
      )}
    </header>
  );
}
