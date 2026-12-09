import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { requireAdmin, logAdminAudit } from "@/lib/auth/guards";
import { createSupabaseServiceClient } from "@/lib/supabase/server";
import { artistSettingsUpdateSchema } from "@/lib/validation/schemas";

const contentPayloadSchema = z.object({
  settings: artistSettingsUpdateSchema.partial().optional(),
  achievements: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(160),
        subtitle: z.string().trim().max(160).optional(),
        year: z.string().trim().max(24).optional(),
      })
    )
    .optional(),
  studio_photos: z
    .array(
      z.object({
        url: z.string().trim().min(1).max(500),
        caption: z.string().trim().max(240).optional(),
      })
    )
    .optional(),
  sections: z
    .array(
      z.object({
        id: z.string().uuid().optional(),
        page_key: z.string().trim().min(1).max(60),
        section_key: z.string().trim().min(1).max(60),
        title: z.string().trim().max(200).nullable().optional(),
        subtitle: z.string().trim().max(200).nullable().optional(),
        body_markdown: z.string().trim().max(6000).nullable().optional(),
        cta_label: z.string().trim().max(80).nullable().optional(),
        cta_href: z.string().trim().max(240).nullable().optional(),
        is_visible: z.boolean().default(true),
      })
    )
    .optional(),
  socialLinks: z
    .array(
      z.object({
        id: z.string().uuid().optional(),
        platform: z.string().trim().min(1).max(60),
        label: z.string().trim().min(1).max(80),
        url: z.string().trim().url().max(400),
        icon_name: z.string().trim().max(40).default("globe"),
        is_visible: z.boolean().default(true),
        display_order: z.number().int().min(0).default(0),
      })
    )
    .optional(),
});

export async function GET() {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  const service = createSupabaseServiceClient();
  if (!service) return NextResponse.json({ error: "Service unavailable" }, { status: 503 });

  const [{ data: settings }, { data: sections }, { data: socialLinks }] = await Promise.all([
    service.from("artist_settings").select("*").eq("singleton_key", "default").maybeSingle(),
    service.from("website_sections").select("*").order("display_order", { ascending: true }),
    service.from("social_links").select("*").order("display_order", { ascending: true }),
  ]);

  return NextResponse.json({
    settings,
    sections: sections || [],
    socialLinks: socialLinks || [],
  });
}

export async function PUT(request: NextRequest) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = contentPayloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", issues: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const service = createSupabaseServiceClient();
  if (!service) return NextResponse.json({ error: "Service unavailable" }, { status: 503 });

  if (parsed.data.settings || parsed.data.achievements || parsed.data.studio_photos) {
    const updateData = {
      ...(parsed.data.settings || {}),
      ...(parsed.data.achievements ? { achievements: parsed.data.achievements } : {}),
      ...(parsed.data.studio_photos ? { studio_photos: parsed.data.studio_photos } : {}),
    };
    const { error } = await service
      .from("artist_settings")
      .update(updateData)
      .eq("singleton_key", "default");
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  }

  if (parsed.data.sections) {
    for (const sec of parsed.data.sections) {
      await service.from("website_sections").upsert(
        {
          page_key: sec.page_key,
          section_key: sec.section_key,
          title: sec.title ?? null,
          subtitle: sec.subtitle ?? null,
          body_markdown: sec.body_markdown ?? null,
          cta_label: sec.cta_label ?? null,
          cta_href: sec.cta_href ?? null,
          is_visible: sec.is_visible,
        },
        { onConflict: "page_key,section_key" }
      );
    }
  }

  if (parsed.data.socialLinks) {
    await service.from("social_links").delete().neq("id", "00000000-0000-0000-0000-000000000000");
    if (parsed.data.socialLinks.length > 0) {
      await service.from("social_links").insert(
        parsed.data.socialLinks.map((s, idx) => ({
          platform: s.platform,
          label: s.label,
          url: s.url,
          icon_name: s.icon_name,
          is_visible: s.is_visible,
          display_order: s.display_order ?? idx,
        }))
      );
    }
  }

  await logAdminAudit({
    actorId: guard.auth.userId,
    action: "content.update",
    entityType: "artist_settings",
  });

  return NextResponse.json({ ok: true });
}
