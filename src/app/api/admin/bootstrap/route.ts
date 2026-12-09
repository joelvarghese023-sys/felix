import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createSupabaseServiceClient } from "@/lib/supabase/server";
import { getServerEnv, isSupabaseConfigured } from "@/lib/env";
import { checkMemoryRateLimit, getClientIpFromHeaders, hashClientIp } from "@/lib/security/rate-limit";

const bootstrapSchema = z.object({
  token: z.string().min(16),
  email: z.string().email(),
  password: z
    .string()
    .min(12, "Administrator password must be at least 12 characters")
    .max(128),
  displayName: z.string().trim().min(2).max(100).default("Felix"),
});

/**
 * One-time secure administrator initialization endpoint.
 * Strictly blocked if:
 *  - ADMIN_INIT_TOKEN env var is not configured
 *  - Provided token does not match ADMIN_INIT_TOKEN
 *  - An administrator already exists in user_roles
 */
export async function POST(request: NextRequest) {
  const ip = getClientIpFromHeaders(request.headers);
  const ipHash = await hashClientIp(ip);
  const rl = checkMemoryRateLimit({ key: `bootstrap:${ipHash}`, limit: 5, windowMs: 15 * 60_000 });
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many attempts" }, { status: 429 });
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  }

  const env = getServerEnv();
  if (!env.adminInitToken || env.adminInitToken.length < 16) {
    return NextResponse.json(
      { error: "Administrator initialization is disabled (ADMIN_INIT_TOKEN not set)." },
      { status: 403 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = bootstrapSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid input", issues: parsed.error.flatten() },
      { status: 400 }
    );
  }

  if (parsed.data.token !== env.adminInitToken) {
    return NextResponse.json({ error: "Invalid initialization token" }, { status: 403 });
  }

  const service = createSupabaseServiceClient();
  if (!service) {
    return NextResponse.json({ error: "Service unavailable" }, { status: 503 });
  }

  const { count: existingAdmins } = await service
    .from("user_roles")
    .select("id", { count: "exact", head: true })
    .eq("role", "admin");

  if ((existingAdmins || 0) > 0) {
    return NextResponse.json(
      { error: "An administrator account is already initialized." },
      { status: 409 }
    );
  }

  const { data: created, error: createError } = await service.auth.admin.createUser({
    email: parsed.data.email,
    password: parsed.data.password,
    email_confirm: true,
    user_metadata: { display_name: parsed.data.displayName },
  });

  if (createError || !created.user) {
    return NextResponse.json(
      { error: createError?.message || "Failed to create admin user" },
      { status: 400 }
    );
  }

  await service.from("profiles").upsert({
    id: created.user.id,
    email: parsed.data.email,
    display_name: parsed.data.displayName,
  });

  const { error: roleError } = await service.from("user_roles").upsert(
    {
      user_id: created.user.id,
      role: "admin",
      assigned_by: created.user.id,
    },
    { onConflict: "user_id" }
  );

  if (roleError) {
    return NextResponse.json({ error: roleError.message }, { status: 500 });
  }

  await service.from("audit_logs").insert({
    actor_id: created.user.id,
    action: "admin.bootstrap",
    entity_type: "user_roles",
    entity_id: created.user.id,
    metadata: { email: parsed.data.email },
    ip_hash: ipHash,
  });

  return NextResponse.json(
    {
      ok: true,
      message: "Administrator account initialized. Remove or rotate ADMIN_INIT_TOKEN now.",
    },
    { status: 201 }
  );
}
