import { createSupabaseServerClient } from "@/lib/supabase/server";
import type {
  Album,
  ArtistSettings,
  AudioComparison,
  PlayableTrack,
  Playlist,
  ProductionCredit,
  SocialLink,
  StudioService,
  Track,
  WebsiteSection,
} from "@/types/database";

export const DEFAULT_ARTIST_SETTINGS: ArtistSettings = {
  id: "default",
  singleton_key: "default",
  artist_name: "Felix",
  wordmark_text: "musicbyfelix",
  tagline: "Sound. Crafted with intention.",
  logo_url: null,
  hero_image_url: null,
  profile_image_url: null,
  short_bio:
    "[Placeholder Biography] Multi-genre music producer, arranger, and mixing engineer crafting cinematic textures, tactile rhythm, and spacious modern records.",
  full_bio:
    "[Placeholder Full Biography] Edit this section in the Administrator Dashboard under Website Content to share your musical history, studio craft, and artistic direction.",
  musical_background:
    "[Placeholder Musical Background] Add formal training, early instruments, and key milestones from the Administrator Dashboard.",
  production_philosophy:
    "[Placeholder Production Philosophy] Every frequency, silence, and transient serves emotional clarity.",
  genres_influences:
    "Cinematic Electronic, Alternative R&B, Ambient Score, Modern Pop, Acoustic Fusion",
  experience_summary:
    "[Placeholder Experience Summary] Update studio capabilities, notable eras, and workflow highlights in /admin/content.",
  achievements: [],
  studio_photos: [],
  contact_email: "studio@musicbyfelix.example",
  location_label: "Remote Worldwide / Studio Sessions",
  availability_label: "Accepting select production, mixing & scoring enquiries",
  seo_title: "musicbyfelix — Sound. Crafted with intention.",
  seo_description:
    "Explore original releases, curated playlists, production credits, and studio mixing services by musicbyfelix.",
  og_image_url: null,
  footer_text: "Sound. Crafted with intention.",
  copyright_notice: "© 2026 musicbyfelix. All rights reserved.",
  accent_color: "#D4AF37",
  secondary_accent_color: "#E8D6AE",
  storage_quota_bytes: 10737418240,
  storage_warning_threshold_pct: 80,
  max_upload_bytes: 262144000,
  featured_section_visibility: {
    hero: true,
    featuredTracks: true,
    latestReleases: true,
    featuredAlbums: true,
    credits: true,
    comparisons: true,
    services: true,
    cta: true,
  },
  updated_at: new Date().toISOString(),
};

export const DEFAULT_SERVICES: StudioService[] = [
  {
    id: "svc-prod",
    slug: "music-production",
    title: "Full Music Production",
    category: "Music Production",
    short_summary:
      "End-to-end record production from initial demo or voice memo to a release-ready master.",
    description:
      "Comprehensive sonic architecture including arrangement, sound selection, instrumentation, vocal production, and final mix coordination tailored to your artistic voice.",
    deliverables: [
      "Custom instrumental & arrangement",
      "Stem & multitrack organization",
      "Revision rounds included",
      "Mix & master ready delivery",
    ],
    price_label: "Custom Project Quote",
    show_price: false,
    turnaround_estimate: "2–4 weeks per single",
    is_featured: true,
    is_visible: true,
    display_order: 1,
    created_at: "",
    updated_at: "",
  },
  {
    id: "svc-mix",
    slug: "mixing-and-mastering",
    title: "Mixing & Mastering",
    category: "Mixing & Mastering",
    short_summary:
      "Translating raw multitracks into balanced, dynamic, streaming-ready records.",
    description:
      "Precision surgical EQ, tactile analog-style saturation, spatial depth, vocal clarity, and platform-calibrated mastering.",
    deliverables: [
      "Stereo mixed & mastered WAV (24-bit)",
      "Instrumental & acapella passes",
      "TV/Performance mix",
      "Streaming loudness check",
    ],
    price_label: "Custom Project Quote",
    show_price: false,
    turnaround_estimate: "5–7 business days",
    is_featured: true,
    is_visible: true,
    display_order: 2,
    created_at: "",
    updated_at: "",
  },
  {
    id: "svc-arr",
    slug: "arrangement-and-instrumentation",
    title: "Arrangement & Instrumentation",
    category: "Arrangement",
    short_summary:
      "Elevating songwriting with lush harmonic layering, rhythm programming, and dynamic pacing.",
    description:
      "Focused arrangement restructuring, string/synth layering, and rhythmic refinement to give core melodies emotional weight.",
    deliverables: ["Annotated arrangement pass", "Tracked stems", "MIDI & tempo maps"],
    price_label: "Custom Project Quote",
    show_price: false,
    turnaround_estimate: "1–2 weeks",
    is_featured: true,
    is_visible: true,
    display_order: 3,
    created_at: "",
    updated_at: "",
  },
  {
    id: "svc-score",
    slug: "background-scoring-sound-design",
    title: "Background Scoring & Sound Design",
    category: "Background Scoring",
    short_summary:
      "Bespoke original scores and sonic identity for film, trailers, games, and brand films.",
    description:
      "Frame-accurate composition, custom foley, hybrid orchestration, and stem deliverables structured for seamless post-production.",
    deliverables: [
      "Timecode-locked stereo & stem mixes",
      "Custom sonic motifs",
      "Alt-length cutdowns",
    ],
    price_label: "Custom Project Quote",
    show_price: false,
    turnaround_estimate: "Project dependent",
    is_featured: true,
    is_visible: true,
    display_order: 4,
    created_at: "",
    updated_at: "",
  },
];

export const DEFAULT_SOCIAL_LINKS: SocialLink[] = [
  {
    id: "soc-ig",
    platform: "Instagram",
    label: "Instagram (Placeholder)",
    url: "https://instagram.com",
    icon_name: "instagram",
    is_visible: true,
    display_order: 1,
  },
  {
    id: "soc-yt",
    platform: "YouTube",
    label: "YouTube (Placeholder)",
    url: "https://youtube.com",
    icon_name: "youtube",
    is_visible: true,
    display_order: 2,
  },
  {
    id: "soc-sp",
    platform: "Spotify",
    label: "Spotify (Placeholder)",
    url: "https://open.spotify.com",
    icon_name: "disc",
    is_visible: true,
    display_order: 3,
  },
  {
    id: "soc-sc",
    platform: "SoundCloud",
    label: "SoundCloud (Placeholder)",
    url: "https://soundcloud.com",
    icon_name: "audio-lines",
    is_visible: true,
    display_order: 4,
  },
];

export function mapTrackToPlayable(track: Track): PlayableTrack | null {
  const streamingAsset = track.audio_assets?.find((a) => a.asset_kind === "streaming");
  if (!streamingAsset) return null;
  const waveformAsset = track.audio_assets?.find((a) => a.asset_kind === "waveform");
  return {
    id: track.id,
    slug: track.slug,
    title: track.title,
    artistName: track.artist_name,
    featuredArtists: track.featured_artists,
    primaryGenre: track.primary_genre,
    mood: track.mood,
    durationSeconds: Number(track.duration_seconds || streamingAsset.duration_seconds || 0),
    artworkUrl: track.artwork_url || track.album?.cover_image_url || null,
    streamUrl: `/api/stream/${track.id}`,
    waveformPeaks:
      (streamingAsset.waveform_peaks as number[] | null) ||
      (waveformAsset?.waveform_peaks as number[] | null) ||
      null,
    albumTitle: track.album?.title || null,
    albumSlug: track.album?.slug || null,
    bpm: track.bpm,
    musicalKey: track.musical_key,
    releaseDate: track.release_date,
  };
}

export async function getSiteShellData(): Promise<{
  settings: ArtistSettings;
  socialLinks: SocialLink[];
  sections: Record<string, WebsiteSection>;
}> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      settings: DEFAULT_ARTIST_SETTINGS,
      socialLinks: DEFAULT_SOCIAL_LINKS,
      sections: {},
    };
  }

  const [{ data: settingsRow }, { data: socialRows }, { data: sectionRows }] = await Promise.all([
    supabase
      .from("artist_settings")
      .select("*")
      .eq("singleton_key", "default")
      .maybeSingle(),
    supabase
      .from("social_links")
      .select("*")
      .eq("is_visible", true)
      .order("display_order", { ascending: true }),
    supabase.from("website_sections").select("*").eq("is_visible", true).order("display_order"),
  ]);

  const sections: Record<string, WebsiteSection> = {};
  for (const sec of (sectionRows as WebsiteSection[]) || []) {
    sections[`${sec.page_key}:${sec.section_key}`] = sec;
  }

  return {
    settings: (settingsRow as ArtistSettings | null) || DEFAULT_ARTIST_SETTINGS,
    socialLinks:
      socialRows && socialRows.length > 0 ? (socialRows as SocialLink[]) : DEFAULT_SOCIAL_LINKS,
    sections,
  };
}

export async function getPublishedTracks(options?: {
  featuredOnly?: boolean;
  limit?: number;
  genre?: string;
  mood?: string;
  year?: string;
  search?: string;
  sort?: "newest" | "oldest" | "title" | "popular";
}): Promise<Track[]> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return [];

  let query = supabase
    .from("tracks")
    .select(
      `
      *,
      album:albums(id, slug, title, cover_image_url),
      audio_assets(id, asset_kind, mime_type, duration_seconds, waveform_peaks, is_primary)
    `
    )
    .eq("status", "published")
    .eq("visibility", "public");

  if (options?.featuredOnly) {
    query = query.eq("is_featured", true);
  }
  if (options?.genre && options.genre !== "all") {
    query = query.eq("primary_genre", options.genre);
  }
  if (options?.mood && options.mood !== "all") {
    query = query.eq("mood", options.mood);
  }
  if (options?.year && options.year !== "all") {
    query = query
      .gte("release_date", `${options.year}-01-01`)
      .lte("release_date", `${options.year}-12-31`);
  }
  if (options?.search) {
    const q = options.search.trim().replace(/[,%()]/g, "");
    if (q) {
      query = query.or(`title.ilike.%${q}%,artist_name.ilike.%${q}%,primary_genre.ilike.%${q}%`);
    }
  }

  switch (options?.sort) {
    case "oldest":
      query = query.order("release_date", { ascending: true, nullsFirst: false });
      break;
    case "title":
      query = query.order("title", { ascending: true });
      break;
    case "popular":
      query = query.order("play_count", { ascending: false });
      break;
    case "newest":
    default:
      query = query
        .order("release_date", { ascending: false, nullsFirst: false })
        .order("created_at", { ascending: false });
      break;
  }

  if (options?.limit) {
    query = query.limit(options.limit);
  }

  const { data } = await query;
  return (data as Track[]) || [];
}

export async function getPublishedTrackBySlug(slug: string): Promise<Track | null> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  const { data } = await supabase
    .from("tracks")
    .select(
      `
      *,
      album:albums(id, slug, title, cover_image_url),
      audio_assets(id, asset_kind, mime_type, duration_seconds, sample_rate_hz, bitrate_kbps, waveform_peaks, is_primary)
    `
    )
    .eq("slug", slug)
    .eq("status", "published")
    .in("visibility", ["public", "unlisted"])
    .maybeSingle();

  return (data as Track | null) || null;
}

export async function getPublishedAlbums(options?: {
  featuredOnly?: boolean;
  limit?: number;
}): Promise<Album[]> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return [];

  let query = supabase
    .from("albums")
    .select("*")
    .eq("status", "published")
    .order("release_date", { ascending: false, nullsFirst: false });

  if (options?.featuredOnly) {
    query = query.eq("is_featured", true);
  }
  if (options?.limit) {
    query = query.limit(options.limit);
  }

  const { data } = await query;
  return (data as Album[]) || [];
}

export async function getPublishedAlbumBySlug(slug: string): Promise<Album | null> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  const { data: album } = await supabase
    .from("albums")
    .select("*")
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();

  if (!album) return null;

  const { data: trackRows } = await supabase
    .from("tracks")
    .select(
      `
      *,
      audio_assets(id, asset_kind, mime_type, duration_seconds, waveform_peaks, is_primary)
    `
    )
    .eq("album_id", album.id)
    .eq("status", "published")
    .order("track_order", { ascending: true });

  return {
    ...(album as Album),
    tracks: (trackRows as Track[]) || [],
  };
}

export async function getPublishedPlaylists(options?: {
  featuredOnly?: boolean;
}): Promise<Playlist[]> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return [];

  let query = supabase
    .from("playlists")
    .select("*")
    .eq("is_public", true)
    .eq("status", "published")
    .order("is_editorial", { ascending: false })
    .order("created_at", { ascending: false });

  if (options?.featuredOnly) {
    query = query.eq("is_featured", true);
  }

  const { data } = await query;
  return (data as Playlist[]) || [];
}

export async function getPublishedProductionCredits(options?: {
  featuredOnly?: boolean;
  limit?: number;
}): Promise<ProductionCredit[]> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return [];

  let query = supabase
    .from("production_credits")
    .select("*")
    .eq("status", "published")
    .order("display_order", { ascending: true })
    .order("release_year", { ascending: false, nullsFirst: false });

  if (options?.featuredOnly) {
    query = query.eq("is_featured", true);
  }
  if (options?.limit) {
    query = query.limit(options.limit);
  }

  const { data } = await query;
  return (data as ProductionCredit[]) || [];
}

export async function getPublishedComparisons(options?: {
  featuredOnly?: boolean;
}): Promise<AudioComparison[]> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return [];

  let query = supabase
    .from("audio_comparisons")
    .select("*")
    .eq("status", "published")
    .order("display_order", { ascending: true });

  if (options?.featuredOnly) {
    query = query.eq("is_featured", true);
  }

  const { data: rows } = await query;
  if (!rows || rows.length === 0) return [];

  const assetIds = rows
    .flatMap((r) => [r.before_asset_id, r.after_asset_id])
    .filter((id): id is string => Boolean(id));

  const assetMap = new Map<string, { peaks: number[] | null; duration: number }>();
  if (assetIds.length > 0) {
    const { data: assets } = await supabase
      .from("audio_assets")
      .select("id, waveform_peaks, duration_seconds")
      .in("id", assetIds);
    for (const a of assets || []) {
      assetMap.set(a.id, {
        peaks: (a.waveform_peaks as number[] | null) || null,
        duration: Number(a.duration_seconds || 0),
      });
    }
  }

  return (rows as AudioComparison[]).map((row) => {
    const beforeMeta = row.before_asset_id ? assetMap.get(row.before_asset_id) : undefined;
    const afterMeta = row.after_asset_id ? assetMap.get(row.after_asset_id) : undefined;
    return {
      ...row,
      before_peaks: beforeMeta?.peaks || null,
      after_peaks: afterMeta?.peaks || null,
      duration_seconds: Math.max(beforeMeta?.duration || 0, afterMeta?.duration || 0),
    };
  });
}

export async function getVisibleServices(): Promise<StudioService[]> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return DEFAULT_SERVICES;

  const { data } = await supabase
    .from("services")
    .select("*")
    .eq("is_visible", true)
    .order("display_order", { ascending: true });

  return data && data.length > 0 ? (data as StudioService[]) : DEFAULT_SERVICES;
}
