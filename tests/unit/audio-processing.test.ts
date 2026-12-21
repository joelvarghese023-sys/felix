import { describe, expect, it } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import {
  computeLoudnessMatchGainDb,
  computeNormalizedPeaksFromSamples,
} from "@/lib/audio/processing";

describe("audio processing & FFmpeg utility", () => {
  it("normalizes waveform peak amplitudes into [0..1]", () => {
    const samples = [0, 0.25, -0.5, 0.1, 0.5, -0.25, 0, 0.125];
    const peaks = computeNormalizedPeaksFromSamples(samples, 4);
    expect(peaks).toHaveLength(4);
    expect(peaks).toEqual([0.5, 1, 1, 0.25]);
  });

  it("computes bounded loudness-match gain delta in dB", () => {
    expect(computeLoudnessMatchGainDb(-18.5, -12.5)).toBe(-6);
    expect(computeLoudnessMatchGainDb(null, -14)).toBe(0);
    expect(computeLoudnessMatchGainDb(-35, -10)).toBe(-18);
  });

  it("executes real FFmpeg local audio processing on a synthetic WAV master", () => {
    const ffCheck = spawnSync("ffmpeg", ["-version"], { encoding: "utf8" });
    if (ffCheck.status !== 0) return; // Skip cleanly in environments without ffmpeg binary

    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "mbf-test-"));
    try {
      const wavPath = path.join(tmpDir, "test-tone.wav");
      const outDir = path.join(tmpDir, "processed");

      // Generate a 2-second 440Hz stereo WAV
      const gen = spawnSync(
        "ffmpeg",
        [
          "-y",
          "-f",
          "lavfi",
          "-i",
          "sine=frequency=440:duration=2:sample_rate=44100",
          "-ac",
          "2",
          wavPath,
        ],
        { encoding: "utf8" }
      );
      expect(gen.status).toBe(0);

      const cli = spawnSync(
        "node",
        ["scripts/process-audio.mjs", "--input", wavPath, "--out", outDir],
        { encoding: "utf8" }
      );
      expect(cli.status).toBe(0);

      expect(fs.existsSync(path.join(outDir, "streaming.mp3"))).toBe(true);
      expect(fs.existsSync(path.join(outDir, "peaks.json"))).toBe(true);
      expect(fs.existsSync(path.join(outDir, "metadata.json"))).toBe(true);

      const peaks = JSON.parse(fs.readFileSync(path.join(outDir, "peaks.json"), "utf8"));
      const meta = JSON.parse(fs.readFileSync(path.join(outDir, "metadata.json"), "utf8"));
      expect(Array.isArray(peaks)).toBe(true);
      expect(peaks.length).toBeGreaterThan(100);
      expect(meta.durationSeconds).toBeGreaterThan(1.8);
      expect(meta.streamingBitrateKbps).toBe(320);
      expect(meta.channels).toBe(2);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  }, 30_000);
});
