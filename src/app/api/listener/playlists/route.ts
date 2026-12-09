import { NextResponse, type NextRequest } from "next/server";
import { requireAuthenticatedUser } from "@/lib/auth/guards";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { playlistInputSchema } from "@/lib/validation/schemas";
import { slugify } from "@/lib/utils";

export async function GET() {
  const guard = await requireAuthenticatedUser();
  if (!guard.ok) return guard.response;

  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ error: "Unavailable" }, { status: 503 });

  const { data, error } = await supabase
    .from("playlists")
    .select(
      "*, playlist_tracks(id, position, track_id, track:tracks(*, audio_assets(id, asset_kind, duration_seconds, waveform_peaks, is_primary)))"
    )
    .eq("owner_id", guard.auth.userId)
    .order("created_at", { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ playlists: data || [] });
}

export async function POST(request: NextRequest) {
  const guard = await requireAuthenticatedUser();
  if (!guard.ok) return guard.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = playlistInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", issues: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ error: "Unavailable" }, { status: 503 });

  const baseSlug = slugify(parsed.data.slug || parsed.data.title) || "playlist";
  const uniqueSlug = `${baseSlug}-${crypto.randomUUID().slice(0, 6)}`;

  // Personal listener playlists cannot set is_editorial or is_featured
  const { data, error } = await supabase
    .from("playlists")
    .insert({
      title: parsed.data.title,
      slug: uniqueSlug,
      description: parsed.data.description || null,
      cover_image_url: parsed.data.cover_image_url || null,
      owner_id: guard.auth.userId,
      is_public: parsed.data.is_public,
      is_editorial: false,
      is_featured: false,
      status: "published",
    })
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ playlist: data }, { status: 201 });
}
