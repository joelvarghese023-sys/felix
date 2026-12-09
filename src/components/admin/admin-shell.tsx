"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Award,
  BarChart3,
  Briefcase,
  Disc3,
  FileEdit,
  HardDrive,
  ListMusic,
  Mail,
  Music2,
  SlidersHorizontal,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";

const ADMIN_NAV = [
  { href: "/admin", label: "Overview & Analytics", icon: BarChart3 },
  { href: "/admin/tracks", label: "Tracks & Audio Upload", icon: Music2 },
  { href: "/admin/albums", label: "Albums & Releases", icon: Disc3 },
  { href: "/admin/playlists", label: "Editorial Playlists", icon: ListMusic },
  { href: "/admin/credits", label: "Production Credits", icon: Award },
  { href: "/admin/comparisons", label: "A/B Mix Comparisons", icon: SlidersHorizontal },
  { href: "/admin/services", label: "Services & Pricing", icon: Briefcase },
  { href: "/admin/content", label: "Website Content", icon: FileEdit },
  { href: "/admin/enquiries", label: "Booking Enquiries", icon: Mail },
  { href: "/admin/storage", label: "Storage & Cost Guard", icon: HardDrive },
  { href: "/admin/listeners", label: "Listeners & Audit", icon: Users },
];

export function AdminShell({
  children,
  adminEmail,
}: {
  children: React.ReactNode;
  adminEmail: string;
}) {
  const pathname = usePathname();

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-8 pb-28">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <aside className="lg:col-span-3 xl:col-span-2">
          <div className="editorial-card sticky top-24 p-4 space-y-4">
            <div className="border-b border-[var(--border-subtle)] pb-3">
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">
                Producer Studio
              </p>
              <p className="mt-1 truncate text-xs text-[var(--text-secondary)]">
                {adminEmail}
              </p>
            </div>

            <nav aria-label="Administrator navigation" className="flex flex-col space-y-1">
              {ADMIN_NAV.map((item) => {
                const Icon = item.icon;
                const active =
                  item.href === "/admin"
                    ? pathname === "/admin"
                    : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "flex items-center gap-2.5 px-3 py-2 text-xs font-medium transition-colors border-l-2",
                      active
                        ? "border-[#D4AF37] bg-[#D4AF37]/10 text-[var(--accent-gold)]"
                        : "border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>
        </aside>

        <div className="lg:col-span-9 xl:col-span-10 min-w-0">{children}</div>
      </div>
    </div>
  );
}
