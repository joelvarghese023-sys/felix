import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { ListMusic } from "lucide-react";
import { getPublishedPlaylists } from "@/lib/data/public";
import { Badge, EmptyState } from "@/components/ui/primitives";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Curated Playlists",
  description: "Explore editorial and community public playlists on musicbyfelix.",
};

export default async function PlaylistsPage() {
  const playlists = await getPublishedPlaylists();

  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 pb-28 space-y-10">
      <div className="border-b border-[var(--border-subtle)] pb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--accent-gold)]">
            Curated Sequencing
          </p>
          <h1 className="mt-2 font-serif-editorial text-4xl font-medium sm:text-5xl">
            Studio <span className="italic text-[var(--accent-gold)]">Playlists</span>
          </h1>
        </div>
        <Link
          href="/account"
          className="rounded-full border border-[var(--border-gold)] px-4.5 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--accent-gold)] hover:bg-[#D4AF37]/10"
        >
          Manage Personal Playlists →
        </Link>
      </div>

      {playlists.length > 0 ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {playlists.map((pl) => (
            <Link
              key={pl.id}
              href={`/playlists/${pl.slug}`}
              className="editorial-card group block overflow-hidden"
            >
              <div className="aspect-square overflow-hidden bg-[var(--bg-subtle)]">
                {pl.cover_image_url ? (
                  <img
                    src={pl.cover_image_url}
                    alt={pl.title}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-[#141414]">
                    <ListMusic className="h-12 w-12 text-[#D4AF37]/40" />
                  </div>
                )}
              </div>
              <div className="p-5 space-y-2">
                <Badge variant={pl.is_editorial ? "gold" : "default"}>
                  {pl.is_editorial ? "Editorial" : "Listener Public"}
                </Badge>
                <h2 className="font-serif-editorial text-2xl font-medium group-hover:text-[var(--accent-gold)]">
                  {pl.title}
                </h2>
                {pl.description && (
                  <p className="text-xs text-[var(--text-secondary)] line-clamp-2">
                    {pl.description}
                  </p>
                )}
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={<ListMusic className="h-6 w-6" />}
          title="No Public Playlists Yet"
          description="Editorial playlists created in the Admin Dashboard and public listener playlists will appear here."
        />
      )}
    </div>
  );
}
