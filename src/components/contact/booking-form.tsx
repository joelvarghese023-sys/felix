"use client";

import React, { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, Send } from "lucide-react";
import { bookingEnquirySchema } from "@/lib/validation/schemas";
import { Button, Input, Label, Textarea } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import type { StudioService } from "@/types/database";
import type { z } from "zod";

type BookingFormValues = z.infer<typeof bookingEnquirySchema>;

export function BookingForm({
  services,
  initialService,
}: {
  services: StudioService[];
  initialService?: string;
}) {
  const { notify } = useToast();
  const [submittedId, setSubmittedId] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [startedAt] = useState<number>(() => Date.now());

  const {
    register,
    handleSubmit,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<BookingFormValues>({
    resolver: zodResolver(bookingEnquirySchema),
    defaultValues: {
      full_name: "",
      email: "",
      phone: "",
      service_required: initialService || services[0]?.title || "Film Music Production",
      project_description: "",
      estimated_budget: "",
      preferred_completion_date: "",
      reference_link: "",
      consent_given: true,
      website_hp: "",
      form_started_at: startedAt,
    },
  });

  useEffect(() => {
    if (initialService) setValue("service_required", initialService);
  }, [initialService, setValue]);

  const onSubmit = async (values: BookingFormValues) => {
    setServerError(null);
    try {
      const res = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, form_started_at: startedAt }),
      });
      const data = await res.json();
      if (!res.ok) {
        setServerError(data.error || "Unable to submit enquiry.");
        notify({ title: "Submission error", description: data.error, type: "error" });
        return;
      }
      setSubmittedId(data.enquiryId || "confirmed");
      notify({
        title: "Enquiry received",
        description: "Felix will review your project brief and reply shortly.",
        type: "success",
      });
      reset();
    } catch {
      setServerError("Network error while sending enquiry. Please try again.");
    }
  };

  if (submittedId) {
    return (
      <div className="editorial-card border-[#D4AF37] p-8 sm:p-10 text-center space-y-4">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-[#D4AF37] text-[#D4AF37]">
          <CheckCircle2 className="h-7 w-7" />
        </div>
        <h2 className="font-serif-editorial text-3xl font-medium">Enquiry Received</h2>
        <p className="mx-auto max-w-md text-sm leading-relaxed text-[var(--text-secondary)]">
          Thank you for reaching out. Your project brief has been saved directly to the studio queue (Ref:{" "}
          <span className="font-mono text-xs">{submittedId.slice(0, 8)}</span>). Felix will follow up via email.
        </p>
        <Button variant="outline" onClick={() => setSubmittedId(null)}>
          Send Another Enquiry
        </Button>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="editorial-card p-8 sm:p-10 space-y-6"
    >
      {/* Hidden honeypot against automated bots */}
      <input
        type="text"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="hidden"
        {...register("website_hp")}
      />

      {serverError && (
        <div role="alert" className="rounded-xl border border-red-500/50 bg-red-500/10 p-3.5 text-xs text-red-400">
          {serverError}
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div>
          <Label htmlFor="full_name">Full Name *</Label>
          <Input id="full_name" placeholder="Your full name" {...register("full_name")} />
          {errors.full_name && (
            <p className="mt-1 text-xs text-red-400">{errors.full_name.message}</p>
          )}
        </div>

        <div>
          <Label htmlFor="email">Email Address *</Label>
          <Input
            id="email"
            type="email"
            placeholder="you@example.com"
            {...register("email")}
          />
          {errors.email && (
            <p className="mt-1 text-xs text-red-400">{errors.email.message}</p>
          )}
        </div>

        <div>
          <Label htmlFor="phone">Phone Number (Optional)</Label>
          <Input id="phone" placeholder="+1 / +91 ..." {...register("phone")} />
        </div>

        <div>
          <Label htmlFor="service_required">Service Required *</Label>
          <select
            id="service_required"
            {...register("service_required")}
            className="flex h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 text-sm text-[var(--text-primary)] focus:border-[#D4AF37] focus:outline-none"
          >
            {services.map((s) => (
              <option key={s.id} value={s.title}>
                {s.title}
              </option>
            ))}
            <option value="Custom Music Production">Custom Music Production</option>
            <option value="Collaboration Enquiry">Collaboration Enquiry</option>
          </select>
          {errors.service_required && (
            <p className="mt-1 text-xs text-red-400">{errors.service_required.message}</p>
          )}
        </div>

        <div>
          <Label htmlFor="estimated_budget">Estimated Budget (Optional)</Label>
          <Input
            id="estimated_budget"
            placeholder="e.g. Flexible / Range"
            {...register("estimated_budget")}
          />
        </div>

        <div>
          <Label htmlFor="preferred_completion_date">Preferred Completion Date</Label>
          <Input
            id="preferred_completion_date"
            type="date"
            {...register("preferred_completion_date")}
          />
        </div>
      </div>

      <div>
        <Label htmlFor="reference_link">Reference Track / Mood Link (Optional)</Label>
        <Input
          id="reference_link"
          type="url"
          placeholder="https://..."
          {...register("reference_link")}
        />
        {errors.reference_link && (
          <p className="mt-1 text-xs text-red-400">{errors.reference_link.message}</p>
        )}
      </div>

      <div>
        <Label htmlFor="project_description">Project Description *</Label>
        <Textarea
          id="project_description"
          rows={5}
          placeholder="Share your vision, track count, sonic references, deliverables, and timeline..."
          {...register("project_description")}
        />
        {errors.project_description && (
          <p className="mt-1 text-xs text-red-400">{errors.project_description.message}</p>
        )}
      </div>

      <div className="flex items-start gap-3">
        <input
          id="consent_given"
          type="checkbox"
          className="mt-1 h-4 w-4 accent-[#D4AF37]"
          {...register("consent_given")}
        />
        <label htmlFor="consent_given" className="text-xs leading-relaxed text-[var(--text-secondary)]">
          I consent to musicbyfelix storing my enquiry information securely in order to respond to my booking request.
        </label>
      </div>
      {errors.consent_given && (
        <p className="text-xs text-red-400">{errors.consent_given.message}</p>
      )}

      <Button type="submit" variant="gold" size="lg" disabled={isSubmitting}>
        <Send className="h-4 w-4" />
        {isSubmitting ? "Submitting Enquiry..." : "Submit Booking Enquiry"}
      </Button>
    </form>
  );
}
