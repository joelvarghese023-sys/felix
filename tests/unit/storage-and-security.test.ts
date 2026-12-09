import { describe, expect, it } from "vitest";
import {
  buildStorageObjectKey,
  getRecommendedStorageCorsJson,
  isCategoryPubliclyAccessible,
} from "@/lib/storage/s3";
import { checkMemoryRateLimit, hashClientIp } from "@/lib/security/rate-limit";

describe("storage access boundaries & rate limiting", () => {
  it("never marks original_audio or temp_upload as publicly accessible", () => {
    expect(isCategoryPubliclyAccessible("original_audio")).toBe(false);
    expect(isCategoryPubliclyAccessible("temp_upload")).toBe(false);
    expect(isCategoryPubliclyAccessible("streaming_audio")).toBe(true);
    expect(isCategoryPubliclyAccessible("artwork")).toBe(true);
    expect(isCategoryPubliclyAccessible("comparison_audio")).toBe(true);
  });

  it("constructs partitioned keys per storage prefix category", () => {
    const key = buildStorageObjectKey({
      prefixCategory: "original_audio",
      safeFilename: "master.wav",
      objectId: "abc-123",
    });
    expect(key).toMatch(/^original-audio\/\d{4}-\d{2}\/abc-123-master\.wav$/);
  });

  it("generates CORS config exposing Range headers for Web Audio API & WaveSurfer", () => {
    const cors = getRecommendedStorageCorsJson("https://musicbyfelix.workers.dev");
    expect(cors[0]?.ExposeHeaders).toContain("Content-Range");
    expect(cors[0]?.ExposeHeaders).toContain("Accept-Ranges");
    expect(cors[0]?.AllowedMethods).toContain("GET");
    expect(cors[0]?.AllowedMethods).toContain("PUT");
  });

  it("hashes IPs deterministically without storing raw IPs and enforces rate limits", async () => {
    const h1 = await hashClientIp("203.0.113.1");
    const h2 = await hashClientIp("203.0.113.1");
    const h3 = await hashClientIp("203.0.113.2");
    expect(h1).toBe(h2);
    expect(h1).not.toBe(h3);
    expect(h1).not.toContain("203.0.113");

    const key = `test-rl-${Date.now()}`;
    expect(checkMemoryRateLimit({ key, limit: 2, windowMs: 60_000 }).allowed).toBe(true);
    expect(checkMemoryRateLimit({ key, limit: 2, windowMs: 60_000 }).allowed).toBe(true);
    expect(checkMemoryRateLimit({ key, limit: 2, windowMs: 60_000 }).allowed).toBe(false);
  });
});
