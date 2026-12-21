import { createSupabaseServerClient } from "@/lib/supabase/server";
import felixPeaks from "@/lib/data/felix-peaks.json";
import audioManifestRaw from "@/lib/data/audio-manifest.json";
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

interface ManifestTrackEntry {
  fileName: string;
  title: string;
  mimeType?: string;
  sizeBytes?: number;
  durationSeconds?: number;
  sha256?: string | null;
  localPath?: string | null;
  githubAssetId?: number | null;
  githubAssetUrl?: string | null;
  waveformPeaks?: number[] | null;
}

const AUDIO_MANIFEST_TRACKS = (
  (audioManifestRaw as { tracks?: Record<string, ManifestTrackEntry> }).tracks || {}
);

function resolveManifestStream(slug: string, fallbackLocalPath: string | null): string | null {
  const entry = AUDIO_MANIFEST_TRACKS[slug];
  if (entry && (entry.githubAssetId || entry.githubAssetUrl)) {
    return `/api/github-audio/${slug}`;
  }
  return entry?.localPath || fallbackLocalPath;
}

function resolveManifestPeaks(slug: string, peakKey: string): number[] | null {
  const entry = AUDIO_MANIFEST_TRACKS[slug];
  if (entry?.waveformPeaks && entry.waveformPeaks.length > 0) {
    return entry.waveformPeaks;
  }
  return PEAKS_MAP[peakKey] || null;
}

function resolveManifestDuration(slug: string, fallbackSeconds: number): number {
  const entry = AUDIO_MANIFEST_TRACKS[slug];
  if (entry?.durationSeconds && entry.durationSeconds > 0) {
    return entry.durationSeconds;
  }
  return fallbackSeconds;
}

export interface SelectedWorkAnalysis {
  bitrateKbps: number;
  sampleRateHz: number;
  channels: number;
  lufs: number;
  lra: number;
  truePeakDb: number;
  meanDb: number;
  subBassDb: number;
  lowMidDb: number;
  midDb: number;
  highsDb: number;
  mixInsight: string;
}

export interface SelectedWorkItem {
  number: string;
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  category: "Cover / Arrangement" | "Original Production Study";
  style: string;
  note: string;
  durationSeconds: number;
  streamUrl: string | null;
  waveformPeaks: number[] | null;
  analysis: SelectedWorkAnalysis | null;
}

export const FELIX_CONTACT = {
  phone: "7506905257",
  email: "ivoryechobyfelix@gmail.com",
  location: "Mumbai, Maharashtra",
  portfolioDriveUrl:
    "https://drive.google.com/file/d/1mFrV_uvjl08Q3stWQ6IYsv6-PCZdWf7T/view?usp=drive_link",
};

export const FELIX_IDENTITY_FACTS: Array<{ label: string; value: string }> = [
  { label: "Name", value: "Felix Manoj" },
  { label: "Positioning", value: "Aspiring Music Producer" },
  { label: "Other Roles", value: "Keyboardist, Music Programmer" },
  { label: "Location", value: "Mumbai, Maharashtra" },
  { label: "Education", value: "Master's in Music Production" },
  { label: "Institute", value: "Mumbai Music Institute (MMI) · Aug 2026" },
  { label: "DAW", value: "Logic Pro 12" },
  { label: "Primary Instrument", value: "Keyboard / Piano" },
  { label: "Experience", value: "10+ years" },
  { label: "Phone", value: "7506905257" },
  { label: "Email", value: "ivoryechobyfelix@gmail.com" },
  { label: "Special Interest", value: "Malayalam Film Music & Indian Contemporary" },
];

export const FELIX_SKILLS: string[] = [
  "Logic Pro",
  "MIDI Programming",
  "Music Arrangement",
  "VSTs & Software Instruments",
  "Sound Selection & Layering",
  "Basic Mixing & Mastering",
  "Audio Editing",
  "Keyboard / Piano",
  "Chord Progressions & Music Theory",
  "Basic Recording & Production",
];

export const FELIX_AREAS_OF_INTEREST: string[] = [
  "Malayalam Music",
  "Malayalam Film Music",
  "Bollywood / Hindi Pop",
  "Indian Contemporary Music",
  "Christian & Contemporary Worship",
  "Cinematic / Film-style Production",
  "Sound Programming",
  "Sound Design",
];

export const FELIX_MUSICAL_EXPERIENCE: Array<{ title: string; summary: string }> = [
  {
    title: "Keyboard / Piano — 10+ Years",
    summary:
      "Strong foundation in chords, melodies, accompaniment and song structures, with experience applying keyboard knowledge to arrangement and production.",
  },
  {
    title: "Christian & Contemporary Worship Music",
    summary:
      "Strong familiarity with Christian and contemporary worship music, including keyboard-based accompaniment, chordal arrangements and ensemble-oriented settings. Interested in modern worship production.",
  },
];

export const FELIX_CAREER_OBJECTIVE =
  "To gain practical experience through a music production internship and learn directly from experienced producers, composers, musicians and engineers. I am open to different musical styles and eager to contribute while developing advanced production, sound programming, recording, arrangement, mixing and studio skills.";

export const FELIX_PORTFOLIO_NOTE =
  "These five Malayalam projects are presented in chronological order to show my growth in programming, arrangement, sound selection, VST use and production. The original vocal stems from the source recordings were retained; my contribution is the instrumental production, programming, arrangement, sound selection and supporting musical elements.";

export const FELIX_ARTISTIC_DIRECTION: string[] = [
  "Cinematic and emotional music",
  "Malayalam film music and contemporary Indian arrangements",
  "Piano-driven compositions",
  "Indian rhythms blended with Western instrumentation",
  "Music programming and sound design",
];

export const FELIX_STUDIO_SETUP: Array<{ category: string; item: string }> = [
  { category: "DAW", item: "Logic Pro 12" },
  { category: "Computer", item: "MacBook Pro M4 Pro" },
  { category: "MIDI Controller", item: "Arturia KeyLab Essential 61" },
  { category: "Keyboard", item: "Yamaha PSR-SX900" },
  { category: "Audio Interface", item: "M-Audio M-Track Duo" },
  { category: "Microphone", item: "AKG C214" },
  { category: "Plugins", item: "Waves and Logic Pro stock plugins" },
  { category: "Monitoring", item: "Sennheiser HD 280 Pro and Roland KC-550" },
];

const PEAKS_MAP = felixPeaks as Record<string, number[]>;

export const FELIX_SELECTED_WORKS: SelectedWorkItem[] = [
  {
    number: "01",
    id: "felix-work-01",
    slug: "innalekalil",
    title: "Innalekalil",
    subtitle: "Early Production Work",
    category: "Cover / Arrangement",
    style: "Malayalam · Instrumental Re-Production",
    note: "An early project where I began developing my understanding of instrumental programming, basic arrangement and production workflow.",
    durationSeconds: resolveManifestDuration("innalekalil", 197.15),
    streamUrl: resolveManifestStream("innalekalil", "/audio/01-innalekalil.mp3"),
    waveformPeaks: resolveManifestPeaks("innalekalil", "innalekalil"),
    analysis: {
      bitrateKbps: 160,
      sampleRateHz: 44100,
      channels: 2,
      lufs: -16.5,
      lra: 8.3,
      truePeakDb: -0.1,
      meanDb: -18.7,
      subBassDb: -22.1,
      lowMidDb: -24.9,
      midDb: -26.9,
      highsDb: -37.2,
      mixInsight:
        "Healthy dynamic range (8.3 LU) and safe ceiling (-0.1 dBFS). ~2.5 dB quieter than streaming target (-14 LUFS); gentle bus glue and subtle >5 kHz air lift will add polish.",
    },
  },
  {
    number: "02",
    id: "felix-work-02",
    slug: "ee-angaadi-kavalayil",
    title: "Ee Angaadi Kavalayil",
    subtitle: "Sound Selection & Arrangement",
    category: "Cover / Arrangement",
    style: "Malayalam · Instrumental Re-Production",
    note: "Developed a better understanding of selecting appropriate sounds and applying them within a song arrangement, moving toward more intentional production.",
    durationSeconds: resolveManifestDuration("ee-angaadi-kavalayil", 266.09),
    streamUrl: resolveManifestStream("ee-angaadi-kavalayil", "/audio/02-ee-angaadi-kavalayil.mp3"),
    waveformPeaks: resolveManifestPeaks("ee-angaadi-kavalayil", "ee-angaadi-kavalayil"),
    analysis: {
      bitrateKbps: 160,
      sampleRateHz: 48000,
      channels: 2,
      lufs: -17.4,
      lra: 7.3,
      truePeakDb: -0.1,
      meanDb: -19.1,
      subBassDb: -22.0,
      lowMidDb: -24.2,
      midDb: -27.0,
      highsDb: -42.1,
      mixInsight:
        "Warm, dynamic groove (LRA 7.3 LU) at 48 kHz with a safe peak (-0.1 dBFS), but sits ~3.4 dB below -14 LUFS and has the darkest top end of the set (>5 kHz at -42.1 dB). A gentle 4–8 kHz air shelf, subtle bus compression, and matching export sample rate across the set will improve cohesion.",
    },
  },
  {
    number: "03",
    id: "felix-work-03",
    slug: "theru-there",
    title: "Theru There",
    subtitle: "VSTs & Music Programming",
    category: "Cover / Arrangement",
    style: "Malayalam · Instrumental Re-Production",
    note: "Explored VST instruments, virtual sounds and programming techniques to build and shape the instrumental arrangement.",
    durationSeconds: resolveManifestDuration("theru-there", 244.43),
    streamUrl: resolveManifestStream("theru-there", "/audio/03-theru-there.mp3"),
    waveformPeaks: resolveManifestPeaks("theru-there", "theru-there"),
    analysis: {
      bitrateKbps: 160,
      sampleRateHz: 44100,
      channels: 2,
      lufs: -12.9,
      lra: 7.0,
      truePeakDb: 0.4,
      meanDb: -14.6,
      subBassDb: -17.9,
      lowMidDb: -19.8,
      midDb: -25.5,
      highsDb: -34.4,
      mixInsight:
        "Loudest and brightest mix (-12.9 LUFS), but True Peak hits +0.4 dBFS (inter-sample clip risk). Set limiter ceiling to -1.0 dBTP and trim 250–400 Hz slightly to open vocal presence.",
    },
  },
  {
    number: "04",
    id: "felix-work-04",
    slug: "thodakkam-mangalyam",
    title: "Thodakkam Mangalyam",
    subtitle: "Indian Rhythms",
    category: "Cover / Arrangement",
    style: "Malayalam · Rhythm & Programming",
    note: "Explored incorporating Indian rhythmic elements into contemporary production and integrating them with programmed instruments and modern arrangements.",
    durationSeconds: resolveManifestDuration("thodakkam-mangalyam", 233.69),
    streamUrl: resolveManifestStream("thodakkam-mangalyam", "/audio/04-thodakkam-mangalyam.mp3"),
    waveformPeaks: resolveManifestPeaks("thodakkam-mangalyam", "thodakkam-mangalyam"),
    analysis: {
      bitrateKbps: 160,
      sampleRateHz: 44100,
      channels: 2,
      lufs: -17.9,
      lra: 7.7,
      truePeakDb: 0.0,
      meanDb: -20.3,
      subBassDb: -24.4,
      lowMidDb: -25.8,
      midDb: -27.7,
      highsDb: -35.5,
      mixInsight:
        "Strong dynamic arrangement fusing melodic intro and Indian percussion, but sits ~3.9 dB below -14 LUFS with 0.0 dBFS peak. Parallel drum compression + -1.0 dBTP limiter will boost punch.",
    },
  },
  {
    number: "05",
    id: "felix-work-05",
    slug: "ee-khalbita",
    title: "Ee Khalbita",
    subtitle: "Production Skills & First Collaboration",
    category: "Cover / Arrangement",
    style: "Malayalam · Guitarist Collaboration",
    note: "Combined my learning in sound selection, VSTs, MIDI programming, arrangement and Indian rhythmic elements. This was also my first experience collaborating with a guitarist and incorporating a recorded guitar performance into the production.",
    durationSeconds: resolveManifestDuration("ee-khalbita", 246.62),
    streamUrl: resolveManifestStream("ee-khalbita", "/audio/05-ee-khalbitha.mp3"),
    waveformPeaks: resolveManifestPeaks("ee-khalbita", "ee-khalbitha"),
    analysis: {
      bitrateKbps: 160,
      sampleRateHz: 44100,
      channels: 2,
      lufs: -15.7,
      lra: 4.4,
      truePeakDb: -0.2,
      meanDb: -17.2,
      subBassDb: -20.1,
      lowMidDb: -23.5,
      midDb: -26.7,
      highsDb: -39.3,
      mixInsight:
        "Most consistent dynamic control (LRA 4.4 LU) with live electric guitar intro & solo. Highs >5 kHz are darkest of the set (-39.3 dB) — subtle 3–4 kHz guitar presence & air shelf will elevate sparkle. (Verify song title label: audio sings 'Minnaram veyilil / Ishq Hai'.)",
    },
  },
];

export function getAllSelectedWorks(): SelectedWorkItem[] {
  const knownSlugs = new Set(FELIX_SELECTED_WORKS.map((w) => w.slug));
  const extraEntries = Object.entries(AUDIO_MANIFEST_TRACKS).filter(
    ([slug, entry]) =>
      !knownSlugs.has(slug) && Boolean(entry.githubAssetId || entry.githubAssetUrl || entry.localPath)
  );

  const extras: SelectedWorkItem[] = extraEntries.map(([slug, entry], idx) => ({
    number: String(FELIX_SELECTED_WORKS.length + idx + 1).padStart(2, "0"),
    id: `github-audio-${slug}`,
    slug,
    title: entry.title || slug,
    subtitle: "GitHub Audio Release",
    category: "Original Production Study",
    style: "Audio Release",
    note: "Synced directly from the repository GitHub Releases audio library.",
    durationSeconds: entry.durationSeconds || 0,
    streamUrl:
      entry.githubAssetId || entry.githubAssetUrl
        ? `/api/github-audio/${slug}`
        : entry.localPath || null,
    waveformPeaks: entry.waveformPeaks || null,
    analysis: null,
  }));

  return [...FELIX_SELECTED_WORKS, ...extras];
}

export function mapSelectedWorkToPlayable(item: SelectedWorkItem): PlayableTrack | null {
  if (!item.streamUrl) return null;
  return {
    id: item.id,
    slug: item.slug,
    title: `${item.number} — ${item.title}`,
    artistName: "Felix Manoj (Instrumental Re-Production)",
    primaryGenre: item.style,
    mood: item.subtitle,
    durationSeconds: item.durationSeconds,
    artworkUrl: null,
    streamUrl: item.streamUrl,
    waveformPeaks: item.waveformPeaks,
    albumTitle: "Selected Production Projects",
    releaseDate: "2026",
  };
}

export const DEFAULT_ARTIST_SETTINGS: ArtistSettings = {
  id: "default",
  singleton_key: "default",
  artist_name: "Felix Manoj",
  wordmark_text: "musicbyfelix",
  tagline: "Music. Crafted with emotion.",
  logo_url: null,
  hero_image_url: null,
  profile_image_url: null,
  short_bio:
    "Aspiring music producer with a strong musical foundation and 10+ years of keyboard experience. Completed a Master's in Music Production from Mumbai Music Institute (MMI) in August 2026. Focused on Malayalam film music, Bollywood/Hindi pop, Indian contemporary, and cinematic production.",
  full_bio:
    "Aspiring music producer with a strong musical foundation and 10+ years of keyboard experience. Completed a Master's in Music Production from Mumbai Music Institute (MMI) in August 2026.\n\nMy primary focus is Malayalam music, with a strong interest in Bollywood/Hindi pop, Indian contemporary and film-style production. I work with Logic Pro, MIDI programming, arrangement, VSTs, sound selection and basic mixing/mastering, and I am eager to develop further in advanced production, sound programming, sound design and professional studio workflows.\n\nStrong familiarity with Christian and contemporary worship music, including keyboard-based accompaniment, chordal arrangements and ensemble-oriented settings.",
  musical_background:
    "Keyboard / Piano — 10+ Years. Strong foundation in chords, melodies, accompaniment and song structures, with experience applying keyboard knowledge to arrangement and production.",
  production_philosophy:
    "I believe music is more than sounds and arrangements. Every melody, instrument and musical detail contributes to the emotion of a composition. My approach is centred around thoughtful arrangements, expressive instrumentation and creating sounds that serve the music.",
  genres_influences: FELIX_AREAS_OF_INTEREST.join(" · "),
  experience_summary: FELIX_CAREER_OBJECTIVE,
  achievements: [],
  studio_photos: [],
  contact_email: FELIX_CONTACT.email,
  location_label: FELIX_CONTACT.location,
  availability_label:
    "Open to music production internships, collaborations & studio opportunities",
  seo_title: "musicbyfelix — Felix Manoj | Aspiring Music Producer · Keyboardist · Programmer",
  seo_description:
    "Portfolio of Felix Manoj (musicbyfelix) — aspiring music producer, keyboardist, and music programmer based in Mumbai, Maharashtra. MMI Master's in Music Production (Aug 2026).",
  og_image_url: null,
  footer_text:
    "Crafting sounds. Expressing emotions. Telling stories through music.",
  copyright_notice: "© 2026 musicbyfelix · Felix Manoj. All rights reserved.",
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
    id: "svc-film-prod",
    slug: "film-music-production",
    title: "Film Music Production",
    category: "Film Music",
    short_summary:
      "Cinematic arrangements, musical storytelling and background scores.",
    description:
      "Collaborative production and arrangement support shaped around story, mood, and emotional clarity — blending Indian melodic sensibility with Western harmonic depth.",
    deliverables: [
      "Cinematic arrangement drafts",
      "Layered instrumentation & orchestration",
      "Logic Pro 12 project & stem delivery",
      "Iterative revisions with composers/directors",
    ],
    price_label: "Custom Project Quote",
    show_price: false,
    turnaround_estimate: "Project dependent",
    is_featured: true,
    is_visible: true,
    display_order: 1,
    created_at: "",
    updated_at: "",
  },
  {
    id: "svc-programming",
    slug: "music-programming",
    title: "Music Programming",
    category: "Programming",
    short_summary:
      "MIDI programming, VSTs, virtual instruments, Indian rhythms and arrangements.",
    description:
      "Detailed MIDI mockups, expressive VST performances, Indian and contemporary rhythm programming, and structured arrangement preparation in Logic Pro 12.",
    deliverables: [
      "Expressive MIDI & virtual instrument tracks",
      "Rhythm & percussion programming",
      "Tempo-mapped Logic Pro stems",
      "Ready-to-record arrangement beds",
    ],
    price_label: "Custom Project Quote",
    show_price: false,
    turnaround_estimate: "3–7 business days",
    is_featured: true,
    is_visible: true,
    display_order: 2,
    created_at: "",
    updated_at: "",
  },
  {
    id: "svc-piano",
    slug: "piano-and-keys",
    title: "Keyboard / Piano",
    category: "Keys & Harmony",
    short_summary:
      "10+ years of keyboard/piano performance, worship accompaniment, chords & melodies.",
    description:
      "Rooted in 10+ years of keyboard and piano experience, Western harmonic theory, and contemporary worship ensemble playing.",
    deliverables: [
      "Clean MIDI & stereo audio keyboard takes",
      "Chord progressions & voicings",
      "Melodic sketches & accompaniment beds",
    ],
    price_label: "Custom Project Quote",
    show_price: false,
    turnaround_estimate: "2–5 business days",
    is_featured: true,
    is_visible: true,
    display_order: 3,
    created_at: "",
    updated_at: "",
  },
  {
    id: "svc-audio-prod",
    slug: "audio-production",
    title: "Audio Production",
    category: "Production Workflow",
    short_summary:
      "Audio editing, basic mixing & mastering, recording and DAW workflows.",
    description:
      "Clean Logic Pro session organization, audio editing, basic mixing & mastering passes, and collaborative studio workflow support.",
    deliverables: [
      "Organized Logic Pro session & edits",
      "Basic recording & vocal editing support",
      "Balanced rough & streaming mix passes",
      "Stereo & stem exports",
    ],
    price_label: "Custom Project Quote",
    show_price: false,
    turnaround_estimate: "5–10 business days",
    is_featured: true,
    is_visible: true,
    display_order: 4,
    created_at: "",
    updated_at: "",
  },
];

export const DEFAULT_SOCIAL_LINKS: SocialLink[] = [
  {
    id: "soc-gdrive",
    platform: "Google Drive Portfolio",
    label: "Google Drive Portfolio",
    url: FELIX_CONTACT.portfolioDriveUrl,
    icon_name: "folder",
    is_visible: true,
    display_order: 1,
  },
  {
    id: "soc-ig",
    platform: "Instagram",
    label: "Instagram",
    url: "https://instagram.com",
    icon_name: "instagram",
    is_visible: true,
    display_order: 2,
  },
  {
    id: "soc-yt",
    platform: "YouTube",
    label: "YouTube",
    url: "https://youtube.com",
    icon_name: "youtube",
    is_visible: true,
    display_order: 3,
  },
  {
    id: "soc-sp",
    platform: "Spotify",
    label: "Spotify",
    url: "https://open.spotify.com",
    icon_name: "disc",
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

  if (options?.featuredOnly) query = query.eq("is_featured", true);
  if (options?.genre && options.genre !== "all") query = query.eq("primary_genre", options.genre);
  if (options?.mood && options.mood !== "all") query = query.eq("mood", options.mood);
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

  if (options?.limit) query = query.limit(options.limit);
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

  if (options?.featuredOnly) query = query.eq("is_featured", true);
  if (options?.limit) query = query.limit(options.limit);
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

  if (options?.featuredOnly) query = query.eq("is_featured", true);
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

  if (options?.featuredOnly) query = query.eq("is_featured", true);
  if (options?.limit) query = query.limit(options.limit);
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

  if (options?.featuredOnly) query = query.eq("is_featured", true);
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
