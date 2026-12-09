"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Download, Mail, Trash2 } from "lucide-react";
import { useToast } from "@/components/ui/toast";
import { Badge, Button, Input, Label, Textarea } from "@/components/ui/primitives";
import type { BookingEnquiry, EnquiryStatus } from "@/types/database";

const STATUSES: EnquiryStatus[] = [
  "new",
  "contacted",
  "in_discussion",
  "confirmed",
  "completed",
  "rejected",
  "archived",
];

export default function AdminEnquiriesPage() {
  const { notify } = useToast();
  const [enquiries, setEnquiries] = useState<BookingEnquiry[]>([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [active, setActive] = useState<BookingEnquiry | null>(null);
  const [notesDraft, setNotesDraft] = useState("");

  const load = useCallback(async () => {
    const params = new URLSearchParams();
    if (statusFilter !== "all") params.set("status", statusFilter);
    if (search.trim()) params.set("search", search.trim());
    const res = await fetch(`/api/admin/enquiries?${params.toString()}`);
    if (res.ok) setEnquiries((await res.json()).enquiries || []);
  }, [search, statusFilter]);

  useEffect(() => {
    const t = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(t);
  }, [load]);

  const handleUpdate = async (id: string, patch: { status?: EnquiryStatus; internal_notes?: string }) => {
    const res = await fetch(`/api/admin/enquiries/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      notify({ title: "Enquiry updated", type: "success" });
      load();
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--accent-gold)]">
            Client Pipeline
          </p>
          <h1 className="mt-1 font-serif-editorial text-3xl font-medium sm:text-4xl">
            Booking Enquiries
          </h1>
        </div>
        <Button
          variant="outline"
          onClick={async () => {
            const res = await fetch("/api/admin/enquiries/export");
            if (!res.ok) return;
            const blob = await res.blob();
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = `musicbyfelix-enquiries-${new Date().toISOString().slice(0, 10)}.csv`;
            a.click();
            URL.revokeObjectURL(url);
          }}
        >
          <Download className="h-4 w-4" /> Export CSV
        </Button>
      </div>

      <div className="editorial-card p-4 flex flex-wrap gap-3">
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search client name, email, service..."
          className="w-64 h-9 text-xs"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-9 border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-xs"
        >
          <option value="all">All Statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s.replace("_", " ")}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 space-y-3">
          {enquiries.map((e) => (
            <div
              key={e.id}
              onClick={() => {
                setActive(e);
                setNotesDraft(e.internal_notes || "");
              }}
              className={`editorial-card cursor-pointer p-4 space-y-2 ${
                active?.id === e.id ? "border-[#D4AF37]" : ""
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium text-sm">{e.full_name}</span>
                <Badge variant={e.status === "new" ? "gold" : "default"}>
                  {e.status.replace("_", " ")}
                </Badge>
              </div>
              <p className="text-xs text-[var(--accent-gold)]">{e.service_required}</p>
              <p className="text-xs text-[var(--text-secondary)] line-clamp-2">
                {e.project_description}
              </p>
              <p className="text-[11px] text-[var(--text-muted)]">
                {e.email} · {new Date(e.created_at).toLocaleString()}
              </p>
            </div>
          ))}
          {enquiries.length === 0 && (
            <p className="editorial-card p-8 text-center text-xs text-[var(--text-muted)]">
              No enquiries match this filter.
            </p>
          )}
        </div>

        <div className="lg:col-span-5">
          {active ? (
            <div className="editorial-card sticky top-24 p-6 space-y-4">
              <div className="flex items-start justify-between">
                <div>
                  <h2 className="font-serif-editorial text-2xl">{active.full_name}</h2>
                  <p className="text-xs text-[var(--text-muted)]">{active.email}</p>
                  {active.phone && <p className="text-xs text-[var(--text-muted)]">{active.phone}</p>}
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    if (!confirm("Permanently delete this enquiry?")) return;
                    await fetch(`/api/admin/enquiries/${active.id}`, { method: "DELETE" });
                    setActive(null);
                    load();
                  }}
                  className="p-1.5 text-red-400"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              <div className="text-xs space-y-1 border-y border-[var(--border-subtle)] py-3">
                <p><strong>Service:</strong> {active.service_required}</p>
                <p><strong>Budget:</strong> {active.estimated_budget || "—"}</p>
                <p><strong>Target Date:</strong> {active.preferred_completion_date || "—"}</p>
                {active.reference_link && (
                  <p>
                    <strong>Reference:</strong>{" "}
                    <a
                      href={active.reference_link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#D4AF37] underline"
                    >
                      Open Link
                    </a>
                  </p>
                )}
              </div>

              <p className="text-xs leading-relaxed whitespace-pre-wrap text-[var(--text-secondary)]">
                {active.project_description}
              </p>

              <div>
                <Label>Status</Label>
                <select
                  value={active.status}
                  onChange={(e) => {
                    const next = e.target.value as EnquiryStatus;
                    setActive({ ...active, status: next });
                    handleUpdate(active.id, { status: next });
                  }}
                  className="flex h-9 w-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-xs"
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s.replace("_", " ")}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <Label>Internal Studio Notes</Label>
                <Textarea
                  value={notesDraft}
                  onChange={(e) => setNotesDraft(e.target.value)}
                  rows={3}
                />
                <Button
                  variant="gold"
                  size="sm"
                  className="mt-2"
                  onClick={() => handleUpdate(active.id, { internal_notes: notesDraft })}
                >
                  Save Notes
                </Button>
              </div>

              <a
                href={`mailto:${active.email}?subject=${encodeURIComponent(`Re: ${active.service_required} — musicbyfelix`)}`}
                className="inline-flex w-full items-center justify-center gap-2 border border-[var(--border-gold)] py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#D4AF37] hover:bg-[#D4AF37]/10"
              >
                <Mail className="h-4 w-4" /> Reply via Email Client
              </a>
            </div>
          ) : (
            <div className="editorial-card p-8 text-center text-xs text-[var(--text-muted)]">
              Select an enquiry from the list to view full details, update status, or save notes.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
