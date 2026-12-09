"use client";

import React, { useEffect, useState } from "react";
import { Badge } from "@/components/ui/primitives";

interface ListenerItem {
  id: string;
  email: string;
  display_name: string | null;
  role: string;
  created_at: string;
}

interface AuditItem {
  id: string;
  action: string;
  entity_type: string;
  entity_id: string | null;
  created_at: string;
}

export default function AdminListenersPage() {
  const [listeners, setListeners] = useState<ListenerItem[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditItem[]>([]);

  useEffect(() => {
    fetch("/api/admin/listeners")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) {
          setListeners(d.listeners || []);
          setAuditLogs(d.auditLogs || []);
        }
      });
  }, []);

  return (
    <div className="space-y-8">
      <div className="border-b border-[var(--border-subtle)] pb-5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--accent-gold)]">
          Security & Community
        </p>
        <h1 className="mt-1 font-serif-editorial text-3xl font-medium sm:text-4xl">
          Registered Listeners & Audit Trail
        </h1>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="editorial-card overflow-x-auto">
          <h2 className="border-b border-[var(--border-subtle)] p-4 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--accent-gold)]">
            Accounts ({listeners.length})
          </h2>
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--border-subtle)] text-[10px] uppercase text-[var(--text-muted)]">
              <tr>
                <th className="p-3">User</th>
                <th className="p-3">Role</th>
                <th className="p-3">Joined</th>
              </tr>
            </thead>
            <tbody>
              {listeners.map((l) => (
                <tr key={l.id} className="border-b border-[var(--border-subtle)]">
                  <td className="p-3">
                    <p className="font-medium">{l.display_name || "Listener"}</p>
                    <p className="text-[11px] text-[var(--text-muted)]">{l.email}</p>
                  </td>
                  <td className="p-3">
                    <Badge variant={l.role === "admin" ? "gold" : "default"}>{l.role}</Badge>
                  </td>
                  <td className="p-3 text-[var(--text-muted)]">
                    {new Date(l.created_at).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="editorial-card overflow-x-auto">
          <h2 className="border-b border-[var(--border-subtle)] p-4 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--accent-gold)]">
            Administrative Audit Logs
          </h2>
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--border-subtle)] text-[10px] uppercase text-[var(--text-muted)]">
              <tr>
                <th className="p-3">Action</th>
                <th className="p-3">Entity</th>
                <th className="p-3">Timestamp</th>
              </tr>
            </thead>
            <tbody>
              {auditLogs.map((a) => (
                <tr key={a.id} className="border-b border-[var(--border-subtle)]">
                  <td className="p-3 font-mono text-[11px] text-[#D4AF37]">{a.action}</td>
                  <td className="p-3">{a.entity_type}</td>
                  <td className="p-3 text-[var(--text-muted)]">
                    {new Date(a.created_at).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
