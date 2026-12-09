import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { requireAuthenticatedUser } from "@/lib/auth/guards";
import { createSupabaseServerClient, createSupabaseServiceClient } from "@/lib/supabase/server";

const updateAccountSchema = z.object({
  display_name: z.string().trim().min(1).max(120).optional(),
  preferences: z
    .object({
      theme: z.enum(["dark", "light"]).optional(),
      visualizerMode: z
        .enum(["bars", "circular", "oscilloscope", "particles", "goldline"])
        .optional(),
      reducedMotion: z.boolean().optional(),
    })
    .optional(),
});

export async function GET() {
  const guard = await requireAuthenticatedUser();
  if (!guard.ok) return guard.response;

  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ error: "Unavailable" }, { status: 503 });

  const [{ data: profile }, { data: favourites }, { data: playlists }, { data: history }] =
    await Promise.all([
      supabase.from("profiles").select("*").eq("id", guard.auth.userId).maybeSingle(),
      supabase.from("favourites").select("*").eq("user_id", guard.auth.userId),
      supabase.from("playlists").select("*, playlist_tracks(*)").eq("owner_id", guard.auth.userId),
      supabase.from("listening_history").select("*").eq("user_id", guard.auth.userId),
    ]);

  return NextResponse.json({
    profile,
    role: guard.auth.role,
    exportData: {
      exportedAt: new Date().toISOString(),
      profile,
      favourites: favourites || [],
      playlists: playlists || [],
      listeningHistory: history || [],
    },
  });
}

export async function PATCH(request: NextRequest) {
  const guard = await requireAuthenticatedUser();
  if (!guard.ok) return guard.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = updateAccountSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed" }, { status: 400 });
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ error: "Unavailable" }, { status: 503 });

  const { data: existing } = await supabase
    .from("profiles")
    .select("preferences")
    .eq("id", guard.auth.userId)
    .maybeSingle();

  const mergedPrefs = {
    ...(existing?.preferences || { theme: "dark", visualizerMode: "bars", reducedMotion: false }),
    ...(parsed.data.preferences || {}),
  };

  const { error } = await supabase
    .from("profiles")
    .update({
      ...(parsed.data.display_name ? { display_name: parsed.data.display_name } : {}),
      preferences: mergedPrefs,
    })
    .eq("id", guard.auth.userId);

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true, preferences: mergedPrefs });
}

export async function DELETE() {
  const guard = await requireAuthenticatedUser();
  if (!guard.ok) return guard.response;

  if (guard.auth.role === "admin") {
    return NextResponse.json(
      {
        error:
          "The producer administrator account cannot be deleted from the listener self-service workflow.",
      },
      { status: 400 }
    );
  }

  const service = createSupabaseServiceClient();
  if (!service) {
    return NextResponse.json({ error: "Service unavailable" }, { status: 503 });
  }

  const { error } = await service.auth.admin.deleteUser(guard.auth.userId);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, deleted: true });
}
