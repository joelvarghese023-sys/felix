export type AppRole = "listener" | "admin";

export type TrackVisibility = "public" | "unlisted" | "private";
export type TrackStatus = "draft" | "processing" | "ready" | "published" | "failed" | "archived";
export type AudioAssetKind = "original" | "streaming" | "preview" | "waveform";
export type ReleaseType = "single" | "ep" | "album" | "compilation";
export type PublishStatus = "draft" | "published" | "archived";
export type EnquiryStatus =
  | "new"
  | "contacted"
  | "in_discussion"
  | "confirmed"
  | "completed"
  | "rejected"
  | "archived";

export type StoragePrefixCategory =
  | "original_audio"
  | "streaming_audio"
  | "artwork"
  | "artist_photo"
  | "comparison_audio"
  | "waveform_data"
  | "temp_upload";

export type StorageObjectStatus = "pending" | "ready" | "orphaned" | "deleted";
export type UploadMode = "single" | "multipart";
export type UploadSessionStatus =
  | "initiated"
  | "uploading"
  | "completed"
  | "aborted"
  | "failed"
  | "expired";

export interface UserPreferences {
  theme: "dark" | "light";
  visualizerMode: "bars" | "circular" | "oscilloscope" | "particles" | "goldline";
  reducedMotion: boolean;
}

export interface Profile {
  id: string;
  email: string;
  display_name: string | null;
  avatar_url: string | null;
  preferences: UserPreferences;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface StorageObject {
  id: string;
  provider: string;
  bucket: string;
  object_key: string;
  prefix_category: StoragePrefixCategory;
  mime_type: string;
  size_bytes: number;
  sha256_checksum: string | null;
  is_public: boolean;
  status: StorageObjectStatus;
  uploaded_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface AchievementItem {
  title: string;
  subtitle?: string;
  year?: string;
}

export interface StudioPhotoItem {
  url: string;
  caption?: string;
}

export interface ArtistSettings {
  id: string;
  singleton_key: string;
  artist_name: string;
  wordmark_text: string;
  tagline: string;
  logo_url: string | null;
  hero_image_url: string | null;
  profile_image_url: string | null;
  short_bio: string;
  full_bio: string;
  musical_background: string;
  production_philosophy: string;
  genres_influences: string;
  experience_summary: string;
  achievements: AchievementItem[];
  studio_photos: StudioPhotoItem[];
  contact_email: string;
  location_label: string;
  availability_label: string;
  seo_title: string;
  seo_description: string;
  og_image_url: string | null;
  footer_text: string;
  copyright_notice: string;
  accent_color: string;
  secondary_accent_color: string;
  storage_quota_bytes: number;
  storage_warning_threshold_pct: number;
  max_upload_bytes: number;
  featured_section_visibility: Record<string, boolean>;
  updated_at: string;
}

export interface AudioAsset {
  id: string;
  track_id: string | null;
  asset_kind: AudioAssetKind;
  storage_object_id: string | null;
  mime_type: string;
  codec: string | null;
  bitrate_kbps: number | null;
  sample_rate_hz: number | null;
  channels: number | null;
  file_size_bytes: number;
  duration_seconds: number;
  lufs_integrated: number | null;
  true_peak_db: number | null;
  waveform_peaks: number[] | null;
  is_primary: boolean;
  created_at: string;
  updated_at: string;
}

export interface Track {
  id: string;
  slug: string;
  title: string;
  artist_name: string;
  featured_artists: string[];
  composer: string | null;
  producer: string | null;
  mixing_engineer: string | null;
  mastering_engineer: string | null;
  primary_genre: string | null;
  subgenre: string | null;
  mood: string | null;
  bpm: number | null;
  musical_key: string | null;
  release_date: string | null;
  description: string | null;
  copyright_info: string | null;
  isrc: string | null;
  album_id: string | null;
  track_order: number;
  duration_seconds: number;
  artwork_url: string | null;
  artwork_storage_object_id: string | null;
  external_links: Record<string, string>;
  is_featured: boolean;
  visibility: TrackVisibility;
  status: TrackStatus;
  play_count: number;
  created_at: string;
  updated_at: string;
  audio_assets?: AudioAsset[];
  album?: Pick<Album, "id" | "slug" | "title" | "cover_image_url"> | null;
}

export interface PlayableTrack {
  id: string;
  slug: string;
  title: string;
  artistName: string;
  featuredArtists?: string[];
  primaryGenre?: string | null;
  mood?: string | null;
  durationSeconds: number;
  artworkUrl: string | null;
  streamUrl: string;
  waveformPeaks: number[] | null;
  albumTitle?: string | null;
  albumSlug?: string | null;
  bpm?: number | null;
  musicalKey?: string | null;
  releaseDate?: string | null;
}

export interface Album {
  id: string;
  slug: string;
  title: string;
  release_type: ReleaseType;
  artist_name: string;
  cover_image_url: string | null;
  cover_storage_object_id: string | null;
  description: string | null;
  release_date: string | null;
  genre: string | null;
  is_featured: boolean;
  status: PublishStatus;
  created_at: string;
  updated_at: string;
  tracks?: Track[];
}

export interface Playlist {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  cover_image_url: string | null;
  cover_storage_object_id: string | null;
  owner_id: string;
  is_editorial: boolean;
  is_public: boolean;
  is_featured: boolean;
  status: PublishStatus;
  created_at: string;
  updated_at: string;
  tracks?: Track[];
}

export interface ProductionCredit {
  id: string;
  slug: string;
  project_title: string;
  artist_name: string;
  release_year: number | null;
  credit_roles: string[];
  description: string | null;
  artwork_url: string | null;
  artwork_storage_object_id: string | null;
  related_track_id: string | null;
  external_url: string | null;
  is_featured: boolean;
  display_order: number;
  status: PublishStatus;
  created_at: string;
  updated_at: string;
}

export interface AudioComparison {
  id: string;
  slug: string;
  title: string;
  artist_or_project: string;
  description: string | null;
  service_category: string;
  before_label: string;
  after_label: string;
  before_asset_id: string | null;
  after_asset_id: string | null;
  before_lufs: number | null;
  after_lufs: number | null;
  loudness_match_gain_db: number;
  is_featured: boolean;
  status: PublishStatus;
  display_order: number;
  created_at: string;
  updated_at: string;
  before_peaks?: number[] | null;
  after_peaks?: number[] | null;
  duration_seconds?: number;
}

export interface StudioService {
  id: string;
  slug: string;
  title: string;
  category: string;
  short_summary: string;
  description: string;
  deliverables: string[];
  price_label: string | null;
  show_price: boolean;
  turnaround_estimate: string | null;
  is_featured: boolean;
  is_visible: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export interface BookingEnquiry {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  service_required: string;
  project_description: string;
  estimated_budget: string | null;
  preferred_completion_date: string | null;
  reference_link: string | null;
  consent_given: boolean;
  status: EnquiryStatus;
  internal_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface WebsiteSection {
  id: string;
  page_key: string;
  section_key: string;
  title: string | null;
  subtitle: string | null;
  body_markdown: string | null;
  cta_label: string | null;
  cta_href: string | null;
  metadata: Record<string, unknown>;
  is_visible: boolean;
  display_order: number;
}

export interface SocialLink {
  id: string;
  platform: string;
  label: string;
  url: string;
  icon_name: string;
  is_visible: boolean;
  display_order: number;
}

export interface AuditLog {
  id: string;
  actor_id: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  metadata: Record<string, unknown>;
  ip_hash: string | null;
  created_at: string;
}

export interface StorageUsageSummary {
  totalBytes: number;
  quotaBytes: number;
  warningThresholdPct: number;
  remainingBytes: number;
  usedPct: number;
  isWarning: boolean;
  isQuotaExceeded: boolean;
  byCategory: Record<StoragePrefixCategory, number>;
}
