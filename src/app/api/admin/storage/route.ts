import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/guards";
import { getStorageBreakdown } from "@/lib/storage/quota";
import { createSupabaseServiceClient } from "@/lib/supabase/server";

export async function GET() {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  const summary = await getStorageBreakdown();
  const service = createSupabaseServiceClient();

  let perTrack: Array<{
    trackId: string;
    title: string;
    status: string;
    totalBytes: number;
    originalBytes: number;
    streamingBytes: number;
  }> = [];
  let recentSessions: unknown[] = [];

  if (service) {
    const [{ data: tracks }, { data: sessions }] = await Promise.all([
      service
        .from("tracks")
        .select("id, title, status, audio_assets(asset_kind, file_size_bytes)")
        .order("created_at", { ascending: false })
        .limit(50),
      service
        .from("upload_sessions")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(20),
    ]);

    perTrack = (tracks || []).map((t) => {
      const assets = (t.audio_assets as Array<{ asset_kind: string; file_size_bytes: number }>) || [];
      let originalBytes = 0;
      let streamingBytes = 0;
      let totalBytes = 0;
      for (const a of assets) {
        const sz = Number(a.file_size_bytes || 0);
        totalBytes += sz;
        if (a.asset_kind === "original") originalBytes += sz;
        if (a.asset_kind === "streaming") streamingBytes += sz;
      }
      return {
        trackId: t.id,
        title: t.title,
        status: t.status,
        totalBytes,
        originalBytes,
        streamingBytes,
      };
    });
    recentSessions = sessions || [];
  }

  return NextResponse.json({
    summary,
    perTrack,
    recentSessions,
  });
}
