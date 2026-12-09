import { NextResponse } from "next/server";
import { createSupabaseServerClient, createSupabaseServiceClient } from "@/lib/supabase/server";
import type { AppRole } from "@/types/database";

export interface AuthContext {
  userId: string;
  email: string;
  role: AppRole;
}

export async function getCurrentUserWithRole(): Promise<AuthContext | null> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return null;
  }

  const { data: roleRow } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();

  const role: AppRole = roleRow?.role === "admin" ? "admin" : "listener";

  return {
    userId: user.id,
    email: user.email || "",
    role,
  };
}

export async function requireAuthenticatedUser(): Promise<
  { ok: true; auth: AuthContext } | { ok: false; response: NextResponse }
> {
  const auth = await getCurrentUserWithRole();
  if (!auth) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Authentication required" }, { status: 401 }),
    };
  }
  return { ok: true, auth };
}

export async function requireAdmin(): Promise<
  { ok: true; auth: AuthContext } | { ok: false; response: NextResponse }
> {
  const auth = await getCurrentUserWithRole();
  if (!auth) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Authentication required" }, { status: 401 }),
    };
  }
  if (auth.role !== "admin") {
    return {
      ok: false,
      response: NextResponse.json({ error: "Administrator privileges required" }, { status: 403 }),
    };
  }
  return { ok: true, auth };
}

export async function logAdminAudit(params: {
  actorId: string;
  action: string;
  entityType: string;
  entityId?: string | null;
  metadata?: Record<string, unknown>;
  ipHash?: string | null;
}) {
  const service = createSupabaseServiceClient();
  if (!service) return;
  await service.from("audit_logs").insert({
    actor_id: params.actorId,
    action: params.action,
    entity_type: params.entityType,
    entity_id: params.entityId ?? null,
    metadata: params.metadata ?? {},
    ip_hash: params.ipHash ?? null,
  });
}
