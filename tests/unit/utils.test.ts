import { describe, expect, it } from "vitest";
import {
  ALLOWED_AUDIO_EXTENSIONS,
  ALLOWED_AUDIO_MIME_TYPES,
  escapeHtml,
  formatBytes,
  formatDuration,
  isValidSafeUrl,
  sanitizeFilename,
  slugify,
} from "@/lib/utils";

describe("core utilities", () => {
  it("slugifies track and album titles cleanly", () => {
    expect(slugify("Nocturne No. 4 (Extended Mix)")).toBe("nocturne-no-4-extended-mix");
    expect(slugify("  Felix's  Studio   Master! ")).toBe("felixs-studio-master");
  });

  it("sanitizes dangerous path traversal and special characters in filenames", () => {
    expect(sanitizeFilename("../../etc/passwd/My Song (Final) 24bit.WAV")).toBe(
      "my-song-final-24bit.wav"
    );
    expect(sanitizeFilename("Track<>Name?.flac")).toBe("track-name.flac");
  });

  it("formats durations accurately including hours", () => {
    expect(formatDuration(0)).toBe("0:00");
    expect(formatDuration(65)).toBe("1:05");
    expect(formatDuration(3661)).toBe("1:01:01");
  });

  it("formats byte sizes cleanly", () => {
    expect(formatBytes(0)).toBe("0 B");
    expect(formatBytes(1024)).toBe("1.00 KB");
    expect(formatBytes(10737418240)).toBe("10.00 GB");
  });

  it("escapes HTML special characters against XSS", () => {
    expect(escapeHtml('<script>alert("xss")</script>')).toBe(
      "&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;"
    );
  });

  it("rejects javascript: URLs and accepts http/https URLs", () => {
    expect(isValidSafeUrl("https://musicbyfelix.com/tracks/demo")).toBe(true);
    expect(isValidSafeUrl("javascript:alert(1)")).toBe(false);
    expect(isValidSafeUrl("data:text/html,foo")).toBe(false);
  });

  it("accepts expected studio audio formats", () => {
    expect(ALLOWED_AUDIO_EXTENSIONS.has(".wav")).toBe(true);
    expect(ALLOWED_AUDIO_EXTENSIONS.has(".flac")).toBe(true);
    expect(ALLOWED_AUDIO_EXTENSIONS.has(".aiff")).toBe(true);
    expect(ALLOWED_AUDIO_EXTENSIONS.has(".exe")).toBe(false);
    expect(ALLOWED_AUDIO_MIME_TYPES.has("audio/mpeg")).toBe(true);
  });
});
