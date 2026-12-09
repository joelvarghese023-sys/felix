import React from "react";
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { ThemeProvider, useTheme } from "@/components/providers/theme-provider";
import { ToastProvider } from "@/components/ui/toast";
import { PlayerProvider } from "@/components/audio/player-context";
import { AudioComparisonPlayer } from "@/components/audio/comparison-player";
import type { AudioComparison } from "@/types/database";

// Mock WaveSurfer for jsdom component tests
vi.mock("wavesurfer.js", () => ({
  default: {
    create: vi.fn(() => ({
      on: vi.fn(),
      setTime: vi.fn(),
      destroy: vi.fn(),
    })),
  },
}));

function ThemeProbe() {
  const { theme, toggleTheme } = useTheme();
  return (
    <button type="button" onClick={toggleTheme}>
      theme:{theme}
    </button>
  );
}

describe("UI & audio component behavior", () => {
  it("defaults to dark mode and toggles/persists theme preference", () => {
    render(
      <ThemeProvider initialTheme="dark">
        <ThemeProbe />
      </ThemeProvider>
    );

    const btn = screen.getByRole("button");
    expect(btn.textContent).toBe("theme:dark");

    fireEvent.click(btn);
    expect(btn.textContent).toBe("theme:light");
    expect(localStorage.getItem("musicbyfelix-theme")).toBe("light");
  });

  it("renders before-and-after comparison player and switches A/B modes + loudness match", () => {
    const comparison: AudioComparison = {
      id: "cmp-1",
      slug: "nocturne-mix",
      title: "Nocturne Master Translation",
      artist_or_project: "Studio Study",
      description: "Balancing low-mid clarity and stereo headroom.",
      service_category: "Mixing & Mastering",
      before_label: "Before (Raw Mix)",
      after_label: "After (Mastered)",
      before_asset_id: "asset-before",
      after_asset_id: "asset-after",
      before_lufs: -18.5,
      after_lufs: -11.2,
      loudness_match_gain_db: -7.3,
      is_featured: true,
      status: "published",
      display_order: 1,
      created_at: "",
      updated_at: "",
      before_peaks: [0.2, 0.4, 0.3],
      after_peaks: [0.5, 0.8, 0.6],
      duration_seconds: 120,
    };

    render(
      <ThemeProvider>
        <ToastProvider>
          <PlayerProvider>
            <AudioComparisonPlayer comparison={comparison} />
          </PlayerProvider>
        </ToastProvider>
      </ThemeProvider>
    );

    expect(screen.getByText("Nocturne Master Translation")).toBeDefined();
    expect(screen.getByText("Before (Raw Mix)")).toBeDefined();
    expect(screen.getByText("After (Mastered)")).toBeDefined();

    const loudnessBtn = screen.getByRole("button", { name: /Loudness Matched/i });
    fireEvent.click(loudnessBtn);
    expect(screen.getByRole("button", { name: /Original Level/i })).toBeDefined();

    const beforeSwitch = screen.getByRole("button", { name: /A · Before/i });
    fireEvent.click(beforeSwitch);
    expect(beforeSwitch.className).toContain("bg-[var(--text-primary)]");
  });
});
