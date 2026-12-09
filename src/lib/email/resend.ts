import { getServerEnv } from "@/lib/env";
import { escapeHtml } from "@/lib/utils";
import type { BookingEnquiry } from "@/types/database";

export async function sendEnquiryNotificationEmail(enquiry: BookingEnquiry): Promise<{
  sent: boolean;
  reason?: string;
}> {
  const env = getServerEnv();
  if (!env.resendApiKey || !env.enquiryNotificationTo) {
    return { sent: false, reason: "email_not_configured" };
  }

  const subject = `[musicbyfelix Enquiry] ${enquiry.service_required} — ${enquiry.full_name}`;
  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background:#0a0a0a; color:#f7f5ef; padding:24px; border:1px solid #d4af37;">
      <p style="color:#d4af37; letter-spacing:0.15em; text-transform:uppercase; font-size:12px;">musicbyfelix · New Booking Enquiry</p>
      <h2 style="margin:8px 0 16px; color:#ffffff;">${escapeHtml(enquiry.service_required)}</h2>
      <p><strong>Client:</strong> ${escapeHtml(enquiry.full_name)}</p>
      <p><strong>Email:</strong> ${escapeHtml(enquiry.email)}</p>
      ${enquiry.phone ? `<p><strong>Phone:</strong> ${escapeHtml(enquiry.phone)}</p>` : ""}
      ${enquiry.estimated_budget ? `<p><strong>Budget:</strong> ${escapeHtml(enquiry.estimated_budget)}</p>` : ""}
      ${enquiry.preferred_completion_date ? `<p><strong>Target Date:</strong> ${escapeHtml(enquiry.preferred_completion_date)}</p>` : ""}
      ${enquiry.reference_link ? `<p><strong>Reference:</strong> ${escapeHtml(enquiry.reference_link)}</p>` : ""}
      <hr style="border-color:#2b2b2b; margin:16px 0;" />
      <p style="white-space:pre-wrap; line-height:1.6;">${escapeHtml(enquiry.project_description)}</p>
    </div>
  `;

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.resendApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: env.enquiryNotificationFrom,
        to: [env.enquiryNotificationTo],
        reply_to: enquiry.email,
        subject,
        html,
      }),
    });

    if (!res.ok) {
      return { sent: false, reason: `resend_http_${res.status}` };
    }

    return { sent: true };
  } catch {
    return { sent: false, reason: "resend_network_error" };
  }
}
