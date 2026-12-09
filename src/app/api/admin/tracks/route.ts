import { NextResponse, type NextRequest } from "next/server";
import { requireAdmin, logAdminAudit } from "@/lib/auth/guards";
import { createSupabaseServiceClient } from "@/lib/supabase/server";
import { trackInputSchema } from "@/lib/validation/schemas";
import { slugify } from "@/lib/utils";

export async function GET(request: NextRequest) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  const service = createSupabaseServiceClient();
  if (!service) return NextResponse.json({ error: "Service unavailable" }, { status: 503 });

  const url = new URL(request.url);
  const status = url.searchParams.get("status");
  const search = url.searchParams.get("search");

  let query = service
    .from("tracks")
    .select(
      `
      *,
      album:albums(id, slug, title),
      audio_assets(id, asset_kind, mime_type, file_size_bytes, duration_seconds, bitrate_kbps, sample_rate_hz, waveform_peaks, is_primary)
    `
    )
    .order("created_at", { ascending: false });

  if (status && status !== "all") {
    query = query.eq("status", status);
  }
  if (search) {
    const q = search.trim().replace(/[,%()]/g, "");
    if (q) {
      query = query.or(`title.ilike.%${q}%,artist_name.ilike.%${q}%,primary_genre.ilike.%${q}%`);
    }
  }

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ tracks: data || [] });
}

export async function POST(request: NextRequest) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const raw = body as Record<string, unknown>;
  const normalized = {
    ...raw,
    slug: raw.slug ? String(raw.slug) : slugify(String(raw.title || "track")),
  };

  const parsed = trackInputSchema.safeParse(normalized);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", issues: parsed.error.flatten() },
      { status: 400 }
    );
  }

  // Never allow creating directly in published state before streaming asset exists
  const safeStatus = parsed.data.status === "published" ? "draft" : parsed.data.status;

  const service = createSupabaseServiceClient();
  if (!service) return NextResponse.json({ error: "Service unavailable" }, { status: 503 });

  const { data: track, error } = await service
    .from("tracks")
    .insert({
      ...parsed.data,
      status: safeStatus,
    })
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  await logAdminAudit({
    actorId: guard.auth.userId,
    action: "track.create",
    entityType: "tracks",
    entityId: track.id,
    metadata: { title: track.title, slug: track.slug },
  });

  return NextResponse.json({ track }, { status: 201 });
}
