import React from "react";
import { redirect } from "next/navigation";
import { getCurrentUserWithRole } from "@/lib/auth/guards";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getPublishedTracks, mapTrackToPlayable } from "@/lib/data/public";
import { ListenerDashboard } from "@/components/account/listener-dashboard";
import type { PlayableTrack } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const auth = await getCurrentUserWithRole();
  if (!auth) redirect("/login?next=/account");

  const [supabase, publishedRaw] = await Promise.all([
    createSupabaseServerClient(),
    getPublishedTracks({ limit: 100 }),
  ]);

  let displayName = auth.email.split("@")[0] || "Listener";
  if (supabase) {
    const { data: prof } = await supabase
      .from("profiles")
      .select("display_name")
      .eq("id", auth.userId)
      .maybeSingle();
    if (prof?.display_name) displayName = prof.display_name;
  }

  const availableTracks = publishedRaw
    .map(mapTrackToPlayable)
    .filter((t): t is PlayableTrack => Boolean(t));

  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 pb-28">
      <ListenerDashboard
        userEmail={auth.email}
        initialDisplayName={displayName}
        availableTracks={availableTracks}
      />
    </div>
  );
}
