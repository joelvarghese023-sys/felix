import { NextResponse } from "next/server";
import { requireAdmin, logAdminAudit } from "@/lib/auth/guards";
import { createSupabaseServiceClient } from "@/lib/supabase/server";

function sanitizeCsvCell(value: string | null | undefined): string {
  const raw = (value ?? "").replace(/\r?\n/g, " ");
  // Prevent CSV formula injection (=, +, -, @, tab)
  const safe = /^[=+\-@\t]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

export async function GET() {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  const service = createSupabaseServiceClient();
  if (!service) return NextResponse.json({ error: "Service unavailable" }, { status: 503 });

  const { data, error } = await service
    .from("booking_enquiries")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const header = [
    "ID",
    "Date",
    "Status",
    "Full Name",
    "Email",
    "Phone",
    "Service Required",
    "Budget",
    "Target Completion",
    "Reference Link",
    "Project Description",
    "Internal Notes",
  ].join(",");

  const rows = (data || []).map((row) =>
    [
      row.id,
      row.created_at,
      row.status,
      row.full_name,
      row.email,
      row.phone,
      row.service_required,
      row.estimated_budget,
      row.preferred_completion_date,
      row.reference_link,
      row.project_description,
      row.internal_notes,
    ]
      .map(sanitizeCsvCell)
      .join(",")
  );

  await logAdminAudit({
    actorId: guard.auth.userId,
    action: "enquiry.export_csv",
    entityType: "booking_enquiries",
    metadata: { count: rows.length },
  });

  const csv = [header, ...rows].join("\n");
  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="musicbyfelix-enquiries-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
