import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

// Mock auth guards & storage & supabase before importing route handlers
const mockRequireAdmin = vi.fn();
const mockRequireAuthenticatedUser = vi.fn();
const mockGetCurrentUserWithRole = vi.fn();
const mockServiceClient = {
  from: vi.fn(),
  auth: { admin: { createUser: vi.fn(), deleteUser: vi.fn() } },
};

vi.mock("@/lib/auth/guards", () => ({
  requireAdmin: () => mockRequireAdmin(),
  requireAuthenticatedUser: () => mockRequireAuthenticatedUser(),
  getCurrentUserWithRole: () => mockGetCurrentUserWithRole(),
  logAdminAudit: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: vi.fn().mockResolvedValue(null),
  createSupabaseServiceClient: () => mockServiceClient,
}));

vi.mock("@/lib/env", () => ({
  getPublicEnv: () => ({
    appUrl: "http://localhost:3000",
    siteName: "musicbyfelix",
    supabaseUrl: "https://mock.supabase.co",
    supabaseAnonKey: "mock-anon",
    mediaCdnUrl: "",
    googleOAuthEnabled: false,
  }),
  isSupabaseConfigured: () => true,
  isStorageConfigured: () => true,
  getServerEnv: () => ({
    appUrl: "http://localhost:3000",
    siteName: "musicbyfelix",
    supabaseUrl: "https://mock.supabase.co",
    supabaseAnonKey: "mock-anon",
    supabaseServiceRoleKey: "mock-service-role",
    storageProvider: "b2",
    s3Endpoint: "https://s3.us-west-004.backblazeb2.com",
    s3Region: "us-west-004",
    s3Bucket: "musicbyfelix-media",
    s3AccessKeyId: "mock-key",
    s3SecretAccessKey: "mock-secret",
    storageQuotaBytes: 1000,
    storageWarningThresholdPct: 80,
    maxAudioUploadBytes: 5000,
    uploadPartSizeBytes: 1024,
    adminInitToken: "super-secret-bootstrap-token-1234",
    ipHashSalt: "test-salt",
    resendApiKey: "",
    enquiryNotificationTo: "",
    enquiryNotificationFrom: "",
  }),
}));

vi.mock("@/lib/storage/quota", () => ({
  getStorageBreakdown: vi.fn().mockResolvedValue({
    totalBytes: 900,
    quotaBytes: 1000,
    warningThresholdPct: 80,
    remainingBytes: 100,
    usedPct: 90,
    isWarning: true,
    isQuotaExceeded: false,
    byCategory: {},
  }),
  assertStorageQuotaAllows: vi.fn().mockImplementation(async (incomingBytes: number) => {
    if (900 + incomingBytes > 1000) {
      return {
        allowed: false,
        reason: "Free-tier storage allowance would be exceeded by this upload.",
        summary: { totalBytes: 900, quotaBytes: 1000 },
      };
    }
    return { allowed: true, summary: { totalBytes: 900, quotaBytes: 1000 } };
  }),
}));

describe("API security, authorization & workflow guards", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("blocks unauthorized users from admin tracks endpoint (401 / 403)", async () => {
    const { NextResponse } = await import("next/server");
    const { GET } = await import("@/app/api/admin/tracks/route");

    mockRequireAdmin.mockResolvedValueOnce({
      ok: false,
      response: NextResponse.json({ error: "Authentication required" }, { status: 401 }),
    });
    const r401 = await GET(new NextRequest("http://localhost:3000/api/admin/tracks"));
    expect(r401.status).toBe(401);

    mockRequireAdmin.mockResolvedValueOnce({
      ok: false,
      response: NextResponse.json({ error: "Administrator privileges required" }, { status: 403 }),
    });
    const r403 = await GET(new NextRequest("http://localhost:3000/api/admin/tracks"));
    expect(r403.status).toBe(403);
  });

  it("blocks track publication if no streaming audio asset exists", async () => {
    const { PATCH } = await import("@/app/api/admin/tracks/[id]/route");

    mockRequireAdmin.mockResolvedValue({
      ok: true,
      auth: { userId: "admin-1", email: "felix@example.com", role: "admin" },
    });

    mockServiceClient.from.mockImplementation(() => ({
      select: () => ({
        eq: () => ({
          eq: () => Promise.resolve({ count: 0 }),
        }),
      }),
    }));

    const req = new NextRequest("http://localhost:3000/api/admin/tracks/t1", {
      method: "PATCH",
      body: JSON.stringify({ status: "published" }),
    });

    const res = await PATCH(req, { params: Promise.resolve({ id: "t1" }) });
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.error).toContain("streaming audio asset");
  });

  it("rejects admin bootstrap when invalid token is provided or admin already exists", async () => {
    const { POST } = await import("@/app/api/admin/bootstrap/route");

    const badTokenReq = new NextRequest("http://localhost:3000/api/admin/bootstrap", {
      method: "POST",
      body: JSON.stringify({
        token: "wrong-token-1234567890",
        email: "attacker@example.com",
        password: "Password123456!",
        displayName: "Attacker",
      }),
    });
    const rBad = await POST(badTokenReq);
    expect(rBad.status).toBe(403);

    mockServiceClient.from.mockImplementation(() => ({
      select: () => ({
        eq: () => Promise.resolve({ count: 1 }),
      }),
    }));

    const dupAdminReq = new NextRequest("http://localhost:3000/api/admin/bootstrap", {
      method: "POST",
      headers: { "x-forwarded-for": "198.51.100.2" },
      body: JSON.stringify({
        token: "super-secret-bootstrap-token-1234",
        email: "second@example.com",
        password: "Password123456!",
        displayName: "Second",
      }),
    });
    const rDup = await POST(dupAdminReq);
    expect(rDup.status).toBe(409);
  });

  it("rejects uploads exceeding configured free-tier storage quota", async () => {
    const { POST } = await import("@/app/api/admin/uploads/initiate/route");

    mockRequireAdmin.mockResolvedValue({
      ok: true,
      auth: { userId: "admin-1", email: "felix@example.com", role: "admin" },
    });

    mockServiceClient.from.mockImplementation(() => ({
      select: () => ({
        eq: () => ({
          maybeSingle: () => Promise.resolve({ data: { max_upload_bytes: 5000 } }),
        }),
      }),
    }));

    const req = new NextRequest("http://localhost:3000/api/admin/uploads/initiate", {
      method: "POST",
      body: JSON.stringify({
        filename: "master.wav",
        mimeType: "audio/wav",
        sizeBytes: 500, // 900 existing + 500 > 1000 quota
        prefixCategory: "original_audio",
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(409);
    const json = await res.json();
    expect(json.error).toContain("exceeded");
  });

  it("blocks public media endpoint from serving private original_audio objects", async () => {
    const { GET } = await import("@/app/api/media/[objectId]/route");

    mockServiceClient.from.mockImplementation(() => ({
      select: () => ({
        eq: () => ({
          maybeSingle: () =>
            Promise.resolve({
              data: {
                object_key: "original-audio/2026-12/secret.wav",
                mime_type: "audio/wav",
                prefix_category: "original_audio",
                is_public: false,
                status: "ready",
              },
            }),
        }),
      }),
    }));

    const res = await GET(new NextRequest("http://localhost:3000/api/media/obj-1"), {
      params: Promise.resolve({ objectId: "obj-1" }),
    });
    expect(res.status).toBe(404);
  });

  it("blocks honeypot booking enquiry submissions and saves valid enquiries", async () => {
    const { POST } = await import("@/app/api/enquiries/route");

    const botReq = new NextRequest("http://localhost:3000/api/enquiries", {
      method: "POST",
      headers: { "x-forwarded-for": "198.51.100.11" },
      body: JSON.stringify({
        full_name: "Bot Name",
        email: "bot@example.com",
        service_required: "Mixing & Mastering",
        project_description: "Spam payload longer than fifteen characters",
        consent_given: true,
        website_hp: "http://spam.tld",
      }),
    });
    const rBot = await POST(botReq);
    expect(rBot.status).toBe(400);

    mockServiceClient.from.mockImplementation(() => ({
      insert: () => ({
        select: () => ({
          single: () =>
            Promise.resolve({
              data: {
                id: "enq-123",
                full_name: "Real Artist",
                email: "artist@example.com",
                service_required: "Mixing & Mastering",
                project_description: "Looking for mixing and mastering on a 3-track EP.",
                status: "new",
              },
              error: null,
            }),
        }),
      }),
    }));

    const validReq = new NextRequest("http://localhost:3000/api/enquiries", {
      method: "POST",
      headers: { "x-forwarded-for": "198.51.100.12" },
      body: JSON.stringify({
        full_name: "Real Artist",
        email: "artist@example.com",
        service_required: "Mixing & Mastering",
        project_description: "Looking for mixing and mastering on a 3-track EP.",
        consent_given: true,
        website_hp: "",
        form_started_at: Date.now() - 5000,
      }),
    });
    const rValid = await POST(validReq);
    expect(rValid.status).toBe(201);
  });
});
