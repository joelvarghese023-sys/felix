import { NextResponse, type NextRequest } from "next/server";
import { playbackHeartbeatSchema } from "@/lib/validation/schemas";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import {
  checkMemoryRateLimit,
  getClientIpFromHeaders,
  hashClientIp,
} from "@/lib/security/rate-limit";

export async function POST(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ ok: false, skipped: "db_not_configured" }, { status: 200 });
  }

  const ip = getClientIpFromHeaders(request.headers);
  const ipHash = await hashClientIp(ip);
  const rl = checkMemoryRateLimit({
    key: `playback:${ipHash}`,
    limit: 60,
    windowMs: 60_000,
  });

  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many analytics heartbeats" },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = playbackHeartbeatSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", issues: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ ok: false }, { status: 503 });
  }

  const { data, error } = await supabase.rpc("record_playback_heartbeat", {
    p_session_id: parsed.data.sessionId,
    p_track_id: parsed.data.trackId,
    p_position_seconds: parsed.data.positionSeconds,
    p_delta_seconds: parsed.data.deltaSeconds,
    p_completed: parsed.data.completed,
    p_source_context: parsed.data.sourceContext || null,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data || { ok: true }, { status: 200 });
}
