import { NextResponse, type NextRequest } from "next/server";
import { requireAdmin } from "@/lib/auth/guards";
import { createSupabaseServiceClient } from "@/lib/supabase/server";
import { getStorageBreakdown } from "@/lib/storage/quota";

export async function GET(request: NextRequest) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  const service = createSupabaseServiceClient();
  if (!service) return NextResponse.json({ error: "Service unavailable" }, { status: 503 });

  const url = new URL(request.url);
  const range = url.searchParams.get("range") || "30d";
  const fromParam = url.searchParams.get("from");
  const toParam = url.searchParams.get("to");

  const today = new Date();
  let startDate = new Date(today);
  let endDate = new Date(today);

  if (range === "today") {
    startDate = new Date(today);
  } else if (range === "7d") {
    startDate.setDate(today.getDate() - 6);
  } else if (range === "90d") {
    startDate.setDate(today.getDate() - 89);
  } else if (range === "custom" && fromParam && toParam) {
    startDate = new Date(fromParam);
    endDate = new Date(toParam);
  } else {
    startDate.setDate(today.getDate() - 29);
  }

  const startIso = startDate.toISOString().slice(0, 10);
  const endIso = endDate.toISOString().slice(0, 10);

  const [
    { data: tracks },
    { count: albumsCount },
    { count: playlistsCount },
    { count: listenersCount },
    { data: recentEnquiries },
    { data: dailyRows },
    { data: recentLogs },
    { data: playbackEvents },
    storageSummary,
  ] = await Promise.all([
    service
      .from("tracks")
      .select("id, title, slug, status, primary_genre, play_count, album_id, created_at")
      .order("created_at", { ascending: false }),
    service.from("albums").select("id", { count: "exact", head: true }),
    service.from("playlists").select("id", { count: "exact", head: true }),
    service
      .from("user_roles")
      .select("id", { count: "exact", head: true })
      .eq("role", "listener"),
    service
      .from("booking_enquiries")
      .select("id, full_name, email, service_required, status, created_at")
      .order("created_at", { ascending: false })
      .limit(8),
    service
      .from("daily_analytics")
      .select("stat_date, track_id, qualified_plays, total_listened_seconds, completions, unique_sessions")
      .gte("stat_date", startIso)
      .lte("stat_date", endIso)
      .order("stat_date", { ascending: true }),
    service
      .from("audit_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(12),
    service
      .from("playback_events")
      .select("session_id, user_id, track_id, listened_seconds, is_qualified_play, completed")
      .gte("event_date", startIso)
      .lte("event_date", endIso),
    getStorageBreakdown(),
  ]);

  const allTracks = tracks || [];
  const trackMap = new Map(allTracks.map((t) => [t.id, t]));

  const totalTracks = allTracks.length;
  const publishedTracks = allTracks.filter((t) => t.status === "published").length;
  const draftTracks = allTracks.filter((t) => t.status === "draft" || t.status === "processing").length;

  let totalQualifiedPlays = 0;
  let totalListenedSeconds = 0;
  let totalCompletions = 0;
  const uniqueSessionSet = new Set<string>();

  for (const ev of playbackEvents || []) {
    uniqueSessionSet.add(ev.session_id);
  }

  const dailyByDateMap = new Map<
    string,
    { date: string; plays: number; listeningMinutes: number; completions: number }
  >();
  const trackStatsMap = new Map<
    string,
    { trackId: string; title: string; genre: string; plays: number; listenedSeconds: number; completions: number }
  >();

  for (const row of dailyRows || []) {
    const plays = Number(row.qualified_plays || 0);
    const listened = Number(row.total_listened_seconds || 0);
    const completions = Number(row.completions || 0);
    totalQualifiedPlays += plays;
    totalListenedSeconds += listened;
    totalCompletions += completions;

    const prevDay = dailyByDateMap.get(row.stat_date) || {
      date: row.stat_date,
      plays: 0,
      listeningMinutes: 0,
      completions: 0,
    };
    prevDay.plays += plays;
    prevDay.listeningMinutes = Number((prevDay.listeningMinutes + listened / 60).toFixed(1));
    prevDay.completions += completions;
    dailyByDateMap.set(row.stat_date, prevDay);

    const track = trackMap.get(row.track_id);
    if (track) {
      const prevTrack = trackStatsMap.get(row.track_id) || {
        trackId: row.track_id,
        title: track.title,
        genre: track.primary_genre || "Uncategorized",
        plays: 0,
        listenedSeconds: 0,
        completions: 0,
      };
      prevTrack.plays += plays;
      prevTrack.listenedSeconds += listened;
      prevTrack.completions += completions;
      trackStatsMap.set(row.track_id, prevTrack);
    }
  }

  const genreMap = new Map<string, number>();
  for (const item of trackStatsMap.values()) {
    genreMap.set(item.genre, (genreMap.get(item.genre) || 0) + item.plays);
  }

  const popularTracks = Array.from(trackStatsMap.values())
    .sort((a, b) => b.plays - a.plays)
    .slice(0, 8);

  const popularGenres = Array.from(genreMap.entries())
    .map(([genre, plays]) => ({ genre, plays }))
    .sort((a, b) => b.plays - a.plays);

  const totalSessions = uniqueSessionSet.size;
  const averageListeningSeconds =
    totalSessions > 0 ? Math.round(totalListenedSeconds / totalSessions) : 0;
  const completionRatePct =
    totalQualifiedPlays > 0
      ? Number(Math.min(100, (totalCompletions / totalQualifiedPlays) * 100).toFixed(1))
      : 0;

  return NextResponse.json({
    overview: {
      totalTracks,
      publishedTracks,
      draftTracks,
      totalAlbums: albumsCount || 0,
      totalPlaylists: playlistsCount || 0,
      totalListeners: listenersCount || 0,
      totalQualifiedPlays,
      totalListenedSeconds: Math.round(totalListenedSeconds),
      averageListeningSeconds,
      completionRatePct,
      uniqueListeners: totalSessions,
      storageSummary,
    },
    charts: {
      dailyTrend: Array.from(dailyByDateMap.values()),
      popularTracks,
      popularGenres,
    },
    recentUploads: allTracks.slice(0, 6),
    recentEnquiries: recentEnquiries || [],
    recentActivity: recentLogs || [],
  });
}
