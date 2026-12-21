import { NextResponse } from "next/server";
import { isStorageConfigured, isSupabaseConfigured, getServerEnv } from "@/lib/env";
import audioManifestRaw from "@/lib/data/audio-manifest.json";

export async function GET() {
  const env = getServerEnv();
  const manifestTracks = Object.values(
    (audioManifestRaw as { tracks?: Record<string, { githubAssetId?: number | null; githubAssetUrl?: string | null }> }).tracks || {}
  );
  const githubHostedCount = manifestTracks.filter(
    (t) => Boolean(t.githubAssetId || t.githubAssetUrl)
  ).length;

  return NextResponse.json(
    {
      status: "ok",
      service: "musicbyfelix",
      timestamp: new Date().toISOString(),
      capabilities: {
        database: isSupabaseConfigured(),
        storage: isStorageConfigured(),
        storageProvider: env.storageProvider,
        emailNotifications: Boolean(env.resendApiKey && env.enquiryNotificationTo),
        googleOAuth: env.googleOAuthEnabled,
        githubAudio: {
          repo: env.githubAudioRepo,
          tag: env.githubAudioTag,
          tokenConfigured: Boolean(env.githubAudioToken),
          manifestTrackCount: manifestTracks.length,
          githubHostedCount,
        },
      },
    },
    { status: 200 }
  );
}
