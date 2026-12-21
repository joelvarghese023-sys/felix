import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { Disc3 } from "lucide-react";
import { getPublishedAlbums } from "@/lib/data/public";
import { Badge, EmptyState } from "@/components/ui/primitives";
import { formatReleaseDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Albums & Releases",
  description: "Explore singles, EPs, albums, and compilations released by musicbyfelix.",
};

export default async function ReleasesPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string }>;
}) {
  const { type } = await searchParams;
  const albums = await getPublishedAlbums();
  const filtered =
    type && type !== "all" ? albums.filter((a) => a.release_type === type) : albums;

  const types = ["all", "single", "ep", "album", "compilation"];

  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 pb-28 space-y-10">
      <div className="border-b border-[var(--border-subtle)] pb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--accent-gold)]">
            Discography
          </p>
          <h1 className="mt-2 font-serif-editorial text-4xl font-medium sm:text-5xl">
            Albums & <span className="italic text-[var(--accent-gold)]">Releases</span>
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          {types.map((t) => (
            <Link
              key={t}
              href={t === "all" ? "/releases" : `/releases?type=${t}`}
              className={`rounded-full border px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] transition-colors ${
                (type || "all") === t
                  ? "border-[#D4AF37] bg-[#D4AF37]/15 text-[var(--accent-gold)]"
                  : "border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              {t}
            </Link>
          ))}
        </div>
      </div>

      {filtered.length > 0 ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((album) => (
            <Link
              key={album.id}
              href={`/releases/${album.slug}`}
              className="editorial-card group block overflow-hidden"
            >
              <div className="aspect-square overflow-hidden bg-[var(--bg-subtle)]">
                {album.cover_image_url ? (
                  <img
                    src={album.cover_image_url}
                    alt={album.title}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-[#141414]">
                    <Disc3 className="h-12 w-12 text-[#D4AF37]/40" />
                  </div>
                )}
              </div>
              <div className="p-5 space-y-2">
                <div className="flex items-center justify-between">
                  <Badge variant="gold">{album.release_type}</Badge>
                  <span className="text-xs text-[var(--text-muted)]">
                    {formatReleaseDate(album.release_date)}
                  </span>
                </div>
                <h2 className="font-serif-editorial text-2xl font-medium group-hover:text-[var(--accent-gold)]">
                  {album.title}
                </h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  {album.genre || album.artist_name}
                </p>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={<Disc3 className="h-6 w-6" />}
          title="No Published Releases Yet"
          description="Singles, EPs, albums, and compilations published from the Studio Admin Dashboard will appear here."
        />
      )}
    </div>
  );
}
