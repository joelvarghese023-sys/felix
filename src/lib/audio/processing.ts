export interface ProcessedAudioMetadata {
  durationSeconds: number;
  sampleRateHz: number;
  bitrateKbps: number;
  channels: number;
  codec: string;
  lufsIntegrated: number | null;
  truePeakDb: number | null;
  waveformPeaks: number[];
}

export interface AudioProcessingJob {
  trackId: string;
  originalObjectKey: string;
  targetStreamingKey: string;
  targetFormat: "mp3" | "aac";
  targetBitrateKbps: number;
}

/**
 * Downsamples raw floating-point or 16-bit PCM sample amplitudes into
 * normalized [0..1] waveform peaks for instant WaveSurfer rendering.
 */
export function computeNormalizedPeaksFromSamples(
  samples: ArrayLike<number>,
  targetBins = 800,
  scale = 1
): number[] {
  if (!samples || samples.length === 0 || targetBins <= 0) return [];
  const step = Math.max(1, Math.floor(samples.length / targetBins));
  const rawPeaks: number[] = [];
  let globalMax = 0;

  for (let i = 0; i < targetBins; i++) {
    const start = i * step;
    if (start >= samples.length) break;
    const end = Math.min(samples.length, start + step);
    let maxVal = 0;
    for (let j = start; j < end; j++) {
      const v = Math.abs((samples[j] || 0) / scale);
      if (v > maxVal) maxVal = v;
    }
    if (maxVal > globalMax) globalMax = maxVal;
    rawPeaks.push(maxVal);
  }

  const norm = globalMax > 0 ? globalMax : 1;
  return rawPeaks.map((p) => Number((p / norm).toFixed(3)));
}

export function computeLoudnessMatchGainDb(
  beforeLufs: number | null | undefined,
  afterLufs: number | null | undefined
): number {
  if (
    beforeLufs === null ||
    beforeLufs === undefined ||
    afterLufs === null ||
    afterLufs === undefined ||
    !Number.isFinite(beforeLufs) ||
    !Number.isFinite(afterLufs)
  ) {
    return 0;
  }
  // Gain delta applied to louder version to match quieter version within [-18, +18] dB
  const delta = Number((beforeLufs - afterLufs).toFixed(2));
  return Math.max(-18, Math.min(18, delta));
}
