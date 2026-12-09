import { describe, expect, it } from "vitest";
import {
  artistSettingsUpdateSchema,
  bookingEnquirySchema,
  playbackHeartbeatSchema,
  trackInputSchema,
  uploadInitiateSchema,
} from "@/lib/validation/schemas";

describe("Zod validation schemas", () => {
  it("validates a complete booking enquiry and rejects missing consent", () => {
    const valid = bookingEnquirySchema.safeParse({
      full_name: "Jordan Taylor",
      email: "jordan@example.com",
      service_required: "Mixing & Mastering",
      project_description: "Looking for mixing and mastering on a 5-track ambient EP.",
      consent_given: true,
      website_hp: "",
    });
    expect(valid.success).toBe(true);

    const noConsent = bookingEnquirySchema.safeParse({
      full_name: "Jordan Taylor",
      email: "jordan@example.com",
      service_required: "Mixing & Mastering",
      project_description: "Looking for mixing and mastering on a 5-track ambient EP.",
      consent_given: false,
    });
    expect(noConsent.success).toBe(false);
  });

  it("rejects honeypot spam entries on booking enquiry", () => {
    const bot = bookingEnquirySchema.safeParse({
      full_name: "Bot",
      email: "bot@example.com",
      service_required: "Mixing & Mastering",
      project_description: "Automated spam description exceeding fifteen characters.",
      consent_given: true,
      website_hp: "http://spam.example",
    });
    expect(bot.success).toBe(false);
  });

  it("validates track slugs and upload initiation constraints", () => {
    expect(
      trackInputSchema.safeParse({
        title: "Obsidian Prelude",
        slug: "obsidian-prelude",
      }).success
    ).toBe(true);

    expect(
      trackInputSchema.safeParse({
        title: "Invalid Slug",
        slug: "Invalid Slug!",
      }).success
    ).toBe(false);

    expect(
      uploadInitiateSchema.safeParse({
        filename: "master.wav",
        mimeType: "audio/wav",
        sizeBytes: 50_000_000,
        prefixCategory: "original_audio",
      }).success
    ).toBe(true);
  });

  it("clamps playback heartbeat delta <= 60s and validates hex accent colors", () => {
    expect(
      playbackHeartbeatSchema.safeParse({
        sessionId: "sess-12345678",
        trackId: "11111111-1111-4111-8111-111111111111",
        positionSeconds: 32,
        deltaSeconds: 10,
        completed: false,
      }).success
    ).toBe(true);

    expect(
      playbackHeartbeatSchema.safeParse({
        sessionId: "sess-12345678",
        trackId: "11111111-1111-4111-8111-111111111111",
        positionSeconds: 32,
        deltaSeconds: 500,
      }).success
    ).toBe(false);

    expect(
      artistSettingsUpdateSchema.partial().safeParse({
        accent_color: "#D4AF37",
      }).success
    ).toBe(true);

    expect(
      artistSettingsUpdateSchema.partial().safeParse({
        accent_color: "gold",
      }).success
    ).toBe(false);
  });
});
