"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Award, Disc3, ExternalLink, Play } from "lucide-react";
import type { PlayableTrack, ProductionCredit } from "@/types/database";
import { usePlayer } from "@/components/audio/player-context";
import { Badge, Button, EmptyState } from "@/components/ui/primitives";

const CREDIT_ROLES = [
  "All",
  "Music Production",
  "Composition",
  "Arrangement",
  "Mixing",
  "Mastering",
  "Recording",
  "Sound Design",
  "Instrumentation",
  "Background Scores",
  "Collaborations",
];

export function CreditsClient({
  credits,
  linkedTracksById,
}: {
  credits: ProductionCredit[];
  linkedTracksById: Record<string, PlayableTrack>;
}) {
  const { playTrack } = usePlayer();
  const [selectedRole, setSelectedRole] = useState("All");

  const filtered = useMemo(() => {
    if (selectedRole === "All") return credits;
    return credits.filter((c) =>
      c.credit_roles.some((r) => r.toLowerCase() === selectedRole.toLowerCase())
    );
  }, [credits, selectedRole]);

  return (
    <div className="space-y-10">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter credits by role">
        {CREDIT_ROLES.map((role) => (
          <button
            key={role}
            type="button"
            onClick={() => setSelectedRole(role)}
            className={`rounded-full border px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] transition-colors ${
              selectedRole === role
                ? "border-[#D4AF37] bg-[#D4AF37]/15 text-[var(--accent-gold)]"
                : "border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            {role}
          </button>
        ))}
      </div>

      {filtered.length > 0 ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((credit) => {
            const linked = credit.related_track_id
              ? linkedTracksById[credit.related_track_id]
              : undefined;
            return (
              <article key={credit.id} className="editorial-card flex flex-col justify-between overflow-hidden">
                <div>
                  <div className="aspect-[16/10] bg-[var(--bg-subtle)] overflow-hidden">
                    {credit.artwork_url ? (
                      <img
                        src={credit.artwork_url}
                        alt={credit.project_title}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-[#141414]">
                        <Disc3 className="h-10 w-10 text-[#D4AF37]/40" />
                      </div>
                    )}
                  </div>
                  <div className="p-6 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-xs text-[var(--text-muted)]">
                        {credit.release_year || "Selected Work"}
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {credit.credit_roles.map((r) => (
                          <Badge key={r} variant="gold">
                            {r}
                          </Badge>
                        ))}
                      </div>
                    </div>
                    <h2 className="font-serif-editorial text-2xl font-medium">
                      {credit.project_title}
                    </h2>
                    <p className="text-xs uppercase tracking-[0.14em] text-[var(--text-secondary)]">
                      {credit.artist_name}
                    </p>
                    {credit.description && (
                      <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                        {credit.description}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-[var(--border-subtle)] px-6 py-3.5">
                  {linked ? (
                    <Button
                      variant="gold"
                      size="sm"
                      onClick={() => playTrack(linked, [linked], "credits")}
                    >
                      <Play className="h-3.5 w-3.5" /> Listen
                    </Button>
                  ) : (
                    <span className="text-[11px] uppercase tracking-[0.12em] text-[var(--text-muted)]">
                      Studio Credit
                    </span>
                  )}

                  {credit.external_url && (
                    <a
                      href={credit.external_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--accent-gold)] hover:underline"
                    >
                      Project Link <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={<Award className="h-6 w-6" />}
          title="Collaborations & Credited Releases"
          description={
            credits.length === 0
              ? "Official collaborations and credited projects will be listed here as they are released. Learning covers and arrangement studies are kept separate under Selected Works."
              : `No published credits match the "${selectedRole}" filter.`
          }
          action={
            credits.length === 0 ? (
              <Link
                href="/music#explorations"
                className="inline-flex items-center rounded-full border border-[var(--border-gold)] px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--accent-gold)] hover:bg-[#D4AF37]/10"
              >
                View Covers &amp; Studies →
              </Link>
            ) : undefined
          }
        />
      )}
    </div>
  );
}
