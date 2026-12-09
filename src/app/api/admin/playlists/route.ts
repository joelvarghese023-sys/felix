import { NextResponse, type NextRequest } from "next/server";
import { requireAdmin, logAdminAudit } from "@/lib/auth/guards";
import { createSupabaseServiceClient } from "@/lib/supabase/server";
import { playlistInputSchema } from "@/lib/validation/schemas";
import { slugify } from "@/lib/utils";

export async function GET() {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  const service = createSupabaseServiceClient();
  if (!service) return NextResponse.json({ error: "Service unavailable" }, { status: 503 });

  const { data, error } = await service
    .from("playlists")
    .select("*, playlist_tracks(id, position, track_id, track:tracks(id, title, artist_name))")
    .order("is_editorial", { ascending: false })
    .order("created_at", { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ playlists: data || [] });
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
  const parsed = playlistInputSchema.safeParse({
    ...raw,
    slug: raw.slug ? String(raw.slug) : `${slugify(String(raw.title || "playlist"))}-${crypto.randomUUID().slice(0, 4)}`,
  });

  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed", issues: parsed.error.flatten() }, { status: 400 });
  }

  const service = createSupabaseServiceClient();
  if (!service) return NextResponse.json({ error: "Service unavailable" }, { status: 503 });

  const { data, error } = await service
    .from("playlists")
    .insert({
      ...parsed.data,
      slug: parsed.data.slug || slugify(parsed.data.title),
      owner_id: guard.auth.userId,
      is_editorial: true,
    })
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  await logAdminAudit({
    actorId: guard.auth.userId,
    action: "playlist.create",
    entityType: "playlists",
    entityId: data.id,
    metadata: { title: data.title },
  });

  return NextResponse.json({ playlist: data }, { status: 201 });
}
