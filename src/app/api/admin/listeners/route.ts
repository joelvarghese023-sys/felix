import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/guards";
import { createSupabaseServiceClient } from "@/lib/supabase/server";

export async function GET() {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  const service = createSupabaseServiceClient();
  if (!service) return NextResponse.json({ error: "Service unavailable" }, { status: 503 });

  const [{ data: profiles }, { data: roles }, { data: auditLogs }] = await Promise.all([
    service
      .from("profiles")
      .select("id, email, display_name, created_at, updated_at")
      .order("created_at", { ascending: false })
      .limit(100),
    service.from("user_roles").select("user_id, role"),
    service.from("audit_logs").select("*").order("created_at", { ascending: false }).limit(50),
  ]);

  const roleMap = new Map((roles || []).map((r) => [r.user_id, r.role]));
  const listeners = (profiles || []).map((p) => ({
    ...p,
    role: roleMap.get(p.id) || "listener",
  }));

  return NextResponse.json({ listeners, auditLogs: auditLogs || [] });
}
