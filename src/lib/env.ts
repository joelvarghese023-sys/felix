export function getPublicEnv() {
  return {
    appUrl: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
    siteName: process.env.NEXT_PUBLIC_SITE_NAME || "musicbyfelix",
    supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL || "",
    supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "",
    mediaCdnUrl: process.env.NEXT_PUBLIC_MEDIA_CDN_URL || "",
    googleOAuthEnabled: process.env.NEXT_PUBLIC_GOOGLE_OAUTH_ENABLED === "true",
  };
}

export function isSupabaseConfigured(): boolean {
  const { supabaseUrl, supabaseAnonKey } = getPublicEnv();
  return (
    Boolean(supabaseUrl) &&
    Boolean(supabaseAnonKey) &&
    !supabaseUrl.includes("your-project-ref") &&
    !supabaseAnonKey.includes("your-supabase-anon-key")
  );
}

export function getServerEnv() {
  const pub = getPublicEnv();
  return {
    ...pub,
    supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY || "",
    storageProvider: (process.env.STORAGE_PROVIDER || "b2").toLowerCase(),
    s3Endpoint: process.env.S3_ENDPOINT || "",
    s3Region: process.env.S3_REGION || "auto",
    s3Bucket: process.env.S3_BUCKET || "musicbyfelix-media",
    s3AccessKeyId: process.env.S3_ACCESS_KEY_ID || "",
    s3SecretAccessKey: process.env.S3_SECRET_ACCESS_KEY || "",
    storageQuotaBytes: Number(process.env.STORAGE_QUOTA_BYTES || 10737418240), // 10 GB default
    storageWarningThresholdPct: Number(process.env.STORAGE_WARNING_THRESHOLD_PCT || 80),
    maxAudioUploadBytes: Number(process.env.MAX_AUDIO_UPLOAD_BYTES || 262144000), // 250 MB
    uploadPartSizeBytes: Number(process.env.UPLOAD_PART_SIZE_BYTES || 10485760), // 10 MB
    adminInitToken: process.env.ADMIN_INIT_TOKEN || "",
    ipHashSalt: process.env.IP_HASH_SALT || "musicbyfelix-default-salt-change-in-prod",
    resendApiKey: process.env.RESEND_API_KEY || "",
    enquiryNotificationTo: process.env.ENQUIRY_NOTIFICATION_TO || "",
    enquiryNotificationFrom:
      process.env.ENQUIRY_NOTIFICATION_FROM || "noreply@musicbyfelix.example",
    // Optional GitHub Releases audio library integration (SERVER-ONLY token)
    githubAudioRepo: process.env.GITHUB_AUDIO_REPO || "joelvarghese023-sys/felix",
    githubAudioTag: process.env.GITHUB_AUDIO_TAG || "audio-assets",
    githubAudioToken: process.env.GITHUB_AUDIO_TOKEN || "",
  };
}

export function isStorageConfigured(): boolean {
  const env = getServerEnv();
  return Boolean(
    env.s3Endpoint &&
      env.s3Bucket &&
      env.s3AccessKeyId &&
      env.s3SecretAccessKey &&
      !env.s3AccessKeyId.includes("your-storage-access-key")
  );
}
