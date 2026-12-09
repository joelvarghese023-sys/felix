import { NextResponse, type NextRequest } from "next/server";
import { bookingEnquirySchema } from "@/lib/validation/schemas";
import { createSupabaseServiceClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import {
  checkMemoryRateLimit,
  getClientIpFromHeaders,
  hashClientIp,
} from "@/lib/security/rate-limit";
import { sendEnquiryNotificationEmail } from "@/lib/email/resend";
import type { BookingEnquiry } from "@/types/database";

export async function POST(request: NextRequest) {
  const ip = getClientIpFromHeaders(request.headers);
  const ipHash = await hashClientIp(ip);

  // Strict rate limit: max 5 booking enquiries per 15 minutes per IP
  const rl = checkMemoryRateLimit({
    key: `enquiry:${ipHash}`,
    limit: 5,
    windowMs: 15 * 60_000,
  });

  if (!rl.allowed) {
    return NextResponse.json(
      {
        error: "Rate limit exceeded. Please wait a few minutes before submitting another enquiry.",
      },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }

  const parsed = bookingEnquirySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please verify all required fields.", issues: parsed.error.flatten() },
      { status: 400 }
    );
  }

  // Honeypot & minimum form completion time spam check
  if (parsed.data.website_hp && parsed.data.website_hp.length > 0) {
    return NextResponse.json({ error: "Submission rejected" }, { status: 400 });
  }
  if (parsed.data.form_started_at && Date.now() - parsed.data.form_started_at < 1500) {
    return NextResponse.json(
      { error: "Please take a moment to review your enquiry before submitting." },
      { status: 400 }
    );
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      {
        error:
          "Database is not configured yet in this environment. Please complete Supabase setup to store enquiries.",
      },
      { status: 503 }
    );
  }

  const service = createSupabaseServiceClient();
  if (!service) {
    return NextResponse.json({ error: "Service unavailable" }, { status: 503 });
  }

  const { data: inserted, error } = await service
    .from("booking_enquiries")
    .insert({
      full_name: parsed.data.full_name,
      email: parsed.data.email,
      phone: parsed.data.phone || null,
      service_required: parsed.data.service_required,
      project_description: parsed.data.project_description,
      estimated_budget: parsed.data.estimated_budget || null,
      preferred_completion_date: parsed.data.preferred_completion_date || null,
      reference_link: parsed.data.reference_link || null,
      consent_given: true,
      status: "new",
      source_ip_hash: ipHash,
      user_agent: request.headers.get("user-agent")?.slice(0, 240) || null,
    })
    .select("*")
    .single();

  if (error || !inserted) {
    return NextResponse.json(
      { error: "Unable to save your enquiry right now. Please try again." },
      { status: 500 }
    );
  }

  const emailResult = await sendEnquiryNotificationEmail(inserted as BookingEnquiry);

  return NextResponse.json(
    {
      ok: true,
      enquiryId: inserted.id,
      emailNotified: emailResult.sent,
      message:
        "Thank you — your enquiry has been recorded safely and Felix will respond personally.",
    },
    { status: 201 }
  );
}
