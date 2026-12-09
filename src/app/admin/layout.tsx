import React from "react";
import { redirect } from "next/navigation";
import { getCurrentUserWithRole } from "@/lib/auth/guards";
import { AdminShell } from "@/components/admin/admin-shell";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const auth = await getCurrentUserWithRole();
  if (!auth) {
    redirect("/login?next=/admin");
  }
  if (auth.role !== "admin") {
    redirect("/?error=forbidden");
  }

  return <AdminShell adminEmail={auth.email}>{children}</AdminShell>;
}
