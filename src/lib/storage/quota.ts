import { getServerEnv } from "@/lib/env";
import { createSupabaseServiceClient } from "@/lib/supabase/server";
import type { StoragePrefixCategory, StorageUsageSummary } from "@/types/database";

const EMPTY_BREAKDOWN: Record<StoragePrefixCategory, number> = {
  original_audio: 0,
  streaming_audio: 0,
  artwork: 0,
  artist_photo: 0,
  comparison_audio: 0,
  waveform_data: 0,
  temp_upload: 0,
};

export async function getStorageBreakdown(): Promise<StorageUsageSummary> {
  const env = getServerEnv();
  const service = createSupabaseServiceClient();

  let quotaBytes = env.storageQuotaBytes;
  let warningThresholdPct = env.storageWarningThresholdPct;
  const byCategory: Record<StoragePrefixCategory, number> = { ...EMPTY_BREAKDOWN };
  let totalBytes = 0;

  if (service) {
    const [{ data: settings }, { data: objects }] = await Promise.all([
      service
        .from("artist_settings")
        .select("storage_quota_bytes, storage_warning_threshold_pct")
        .eq("singleton_key", "default")
        .maybeSingle(),
      service
        .from("storage_objects")
        .select("prefix_category, size_bytes, status")
        .neq("status", "deleted"),
    ]);

    if (settings?.storage_quota_bytes) {
      quotaBytes = Number(settings.storage_quota_bytes);
    }
    if (settings?.storage_warning_threshold_pct) {
      warningThresholdPct = Number(settings.storage_warning_threshold_pct);
    }

    for (const obj of objects || []) {
      const cat = obj.prefix_category as StoragePrefixCategory;
      const sz = Number(obj.size_bytes || 0);
      totalBytes += sz;
      if (cat in byCategory) {
        byCategory[cat] += sz;
      }
    }
  }

  const remainingBytes = Math.max(0, quotaBytes - totalBytes);
  const usedPct = quotaBytes > 0 ? Math.min(100, (totalBytes / quotaBytes) * 100) : 0;

  return {
    totalBytes,
    quotaBytes,
    warningThresholdPct,
    remainingBytes,
    usedPct,
    isWarning: usedPct >= warningThresholdPct,
    isQuotaExceeded: totalBytes >= quotaBytes,
    byCategory,
  };
}

export async function assertStorageQuotaAllows(incomingBytes: number): Promise<{
  allowed: boolean;
  summary: StorageUsageSummary;
  reason?: string;
}> {
  const summary = await getStorageBreakdown();
  if (summary.totalBytes + incomingBytes > summary.quotaBytes) {
    return {
      allowed: false,
      summary,
      reason:
        "Free-tier storage allowance would be exceeded by this upload. Archive or clean up orphaned/unused files or update your storage quota configuration.",
    };
  }
  return { allowed: true, summary };
}
