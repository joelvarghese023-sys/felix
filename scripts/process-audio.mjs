#!/usr/bin/env node
/**
 * musicbyfelix — Studio FFmpeg Audio Processing Utility
 *
 * Usage:
 *   1. Local file processing:
 *      npm run process-audio -- --input "./master.wav" --out "./processed-output"
 *
 *   2. Process specific track awaiting streaming asset in Supabase + Storage:
 *      npm run process-audio -- --track-id <uuid>
 *
 *   3. Process all pending tracks awaiting streaming transcode:
 *      npm run process-audio -- --pending
 */

import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import crypto from "node:crypto";
import { spawnSync } from "node:child_process";
import { AwsClient } from "aws4fetch";
import { createClient } from "@supabase/supabase-js";

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const idx = trimmed.indexOf("=");
    if (idx <= 0) continue;
    const key = trimmed.slice(0, idx).trim();
    const val = trimmed.slice(idx + 1).trim().replace(/^["']|["']$/g, "");
    if (!process.env[key]) process.env[key] = val;
  }
}

loadEnvLocal();

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token.startsWith("--")) {
      const k = token.slice(2);
      const next = argv[i + 1];
      if (!next || next.startsWith("--")) {
        args[k] = true;
      } else {
        args[k] = next;
        i += 1;
      }
    }
  }
  return args;
}

function assertFfmpegInstalled() {
  const ff = spawnSync("ffmpeg", ["-version"], { encoding: "utf8" });
  const fp = spawnSync("ffprobe", ["-version"], { encoding: "utf8" });
  if (ff.error || ff.status !== 0 || fp.error || fp.status !== 0) {
    console.error("ERROR: ffmpeg and ffprobe must be installed and available on PATH.");
    process.exit(1);
  }
}

function probeAudio(inputPath) {
  const res = spawnSync(
    "ffprobe",
    ["-v", "quiet", "-print_format", "json", "-show_format", "-show_streams", inputPath],
    { encoding: "utf8" }
  );
  if (res.status !== 0) {
    throw new Error(`ffprobe failed: ${res.stderr}`);
  }
  const info = JSON.parse(res.stdout);
  const audioStream = (info.streams || []).find((s) => s.codec_type === "audio") || {};
  const videoStream = (info.streams || []).find((s) => s.codec_type === "video");
  const durationSeconds = Number(info.format?.duration || audioStream.duration || 0);
  const sampleRateHz = Number(audioStream.sample_rate || 44100);
  const bitrateKbps = Math.round(Number(info.format?.bit_rate || audioStream.bit_rate || 0) / 1000);
  const channels = Number(audioStream.channels || 2);
  const codec = audioStream.codec_name || "unknown";

  return {
    durationSeconds: Number(durationSeconds.toFixed(3)),
    sampleRateHz,
    bitrateKbps,
    channels,
    codec,
    hasEmbeddedArt: Boolean(videoStream),
    tags: info.format?.tags || {},
  };
}

function measureLoudness(inputPath) {
  const res = spawnSync(
    "ffmpeg",
    ["-nostats", "-i", inputPath, "-filter_complex", "ebur128=peak=true", "-f", "null", "-"],
    { encoding: "utf8" }
  );
  const stderr = res.stderr || "";
  const iMatch = stderr.match(/I:\s*(-?\d+(?:\.\d+)?)\s*LUFS/g);
  const tpMatch = stderr.match(/Peak:\s*(-?\d+(?:\.\d+)?)\s*dBFS/g);
  const lastI = iMatch ? iMatch[iMatch.length - 1].match(/-?\d+(?:\.\d+)?/) : null;
  const lastTp = tpMatch ? tpMatch[tpMatch.length - 1].match(/-?\d+(?:\.\d+)?/) : null;
  return {
    lufsIntegrated: lastI ? Number(lastI[0]) : null,
    truePeakDb: lastTp ? Number(lastTp[0]) : null,
  };
}

function generateWaveformPeaks(inputPath, bins = 800) {
  const pcmRes = spawnSync(
    "ffmpeg",
    ["-v", "error", "-i", inputPath, "-ac", "1", "-ar", "8000", "-f", "s16le", "-"],
    { maxBuffer: 64 * 1024 * 1024 }
  );
  if (pcmRes.status !== 0 || !pcmRes.stdout) {
    return [];
  }
  const buf = pcmRes.stdout;
  const sampleCount = Math.floor(buf.length / 2);
  if (sampleCount === 0) return [];
  const step = Math.max(1, Math.floor(sampleCount / bins));
  const raw = [];
  let globalMax = 0;

  for (let i = 0; i < bins; i++) {
    const start = i * step;
    if (start >= sampleCount) break;
    const end = Math.min(sampleCount, start + step);
    let peak = 0;
    for (let j = start; j < end; j++) {
      const sample = Math.abs(buf.readInt16LE(j * 2)) / 32768;
      if (sample > peak) peak = sample;
    }
    if (peak > globalMax) globalMax = peak;
    raw.push(peak);
  }
  const norm = globalMax > 0 ? globalMax : 1;
  return raw.map((v) => Number((v / norm).toFixed(3)));
}

function transcodeStreamingMp3(inputPath, outputPath, sourceSampleRate) {
  // Preserve source sample rate up to 48000 Hz without unnecessary upsampling
  const targetRate = sourceSampleRate > 48000 ? 48000 : sourceSampleRate;
  const res = spawnSync(
    "ffmpeg",
    [
      "-y",
      "-v",
      "error",
      "-i",
      inputPath,
      "-vn",
      "-acodec",
      "libmp3lame",
      "-b:a",
      "320k",
      "-ar",
      String(targetRate),
      "-ac",
      "2",
      "-write_xing",
      "1",
      outputPath,
    ],
    { encoding: "utf8" }
  );
  if (res.status !== 0) {
    throw new Error(`FFmpeg transcode failed: ${res.stderr}`);
  }
}

function extractEmbeddedCover(inputPath, coverPath) {
  const res = spawnSync(
    "ffmpeg",
    ["-y", "-v", "error", "-i", inputPath, "-an", "-vcodec", "mjpeg", coverPath],
    { encoding: "utf8" }
  );
  return res.status === 0 && fs.existsSync(coverPath) && fs.statSync(coverPath).size > 0;
}

function processLocalFile(inputPath, outDir) {
  fs.mkdirSync(outDir, { recursive: true });
  const meta = probeAudio(inputPath);
  const loudness = measureLoudness(inputPath);
  const streamingPath = path.join(outDir, "streaming.mp3");
  const coverPath = path.join(outDir, "cover.jpg");

  console.log(`Transcoding ${path.basename(inputPath)} (${meta.codec}, ${meta.sampleRateHz} Hz) -> 320 kbps MP3...`);
  transcodeStreamingMp3(inputPath, streamingPath, meta.sampleRateHz);

  console.log("Computing normalized 800-point waveform peaks...");
  const waveformPeaks = generateWaveformPeaks(streamingPath, 800);

  let coverExtracted = false;
  if (meta.hasEmbeddedArt) {
    coverExtracted = extractEmbeddedCover(inputPath, coverPath);
  }

  const streamStat = fs.statSync(streamingPath);
  const summary = {
    ...meta,
    ...loudness,
    streamingFileSizeBytes: streamStat.size,
    streamingMimeType: "audio/mpeg",
    streamingBitrateKbps: 320,
    waveformPeaksCount: waveformPeaks.length,
    coverExtracted,
  };

  fs.writeFileSync(path.join(outDir, "peaks.json"), JSON.stringify(waveformPeaks));
  fs.writeFileSync(path.join(outDir, "metadata.json"), JSON.stringify(summary, null, 2));

  return {
    streamingPath,
    coverPath: coverExtracted ? coverPath : null,
    waveformPeaks,
    summary,
  };
}

function createStorageHelper() {
  const endpoint = (process.env.S3_ENDPOINT || "").replace(/\/+$/, "");
  const bucket = process.env.S3_BUCKET || "musicbyfelix-media";
  const accessKeyId = process.env.S3_ACCESS_KEY_ID || "";
  const secretAccessKey = process.env.S3_SECRET_ACCESS_KEY || "";
  const region = process.env.S3_REGION || "auto";
  const provider = (process.env.STORAGE_PROVIDER || "b2").toLowerCase();

  if (!endpoint || !accessKeyId || !secretAccessKey) {
    throw new Error("Missing S3_ENDPOINT / S3_ACCESS_KEY_ID / S3_SECRET_ACCESS_KEY.");
  }

  const client = new AwsClient({ accessKeyId, secretAccessKey, service: "s3", region });
  const objectUrl = (key) =>
    `${endpoint}/${bucket}/${key.split("/").map(encodeURIComponent).join("/")}`;

  return {
    provider,
    bucket,
    async download(key, destPath) {
      const res = await client.fetch(objectUrl(key));
      if (!res.ok) throw new Error(`Download failed (${res.status}) for ${key}`);
      const buf = Buffer.from(await res.arrayBuffer());
      fs.writeFileSync(destPath, buf);
    },
    async upload(key, filePath, contentType) {
      const body = fs.readFileSync(filePath);
      const res = await client.fetch(objectUrl(key), {
        method: "PUT",
        headers: { "Content-Type": contentType },
        body,
      });
      if (!res.ok) throw new Error(`Upload failed (${res.status}) for ${key}`);
      return body.length;
    },
  };
}

async function processRemoteTrack(supabase, storage, trackId) {
  const { data: track } = await supabase
    .from("tracks")
    .select("*, audio_assets(*, storage_objects(*))")
    .eq("id", trackId)
    .single();

  if (!track) throw new Error(`Track ${trackId} not found`);

  const originalAsset = (track.audio_assets || []).find((a) => a.asset_kind === "original");
  if (!originalAsset?.storage_objects?.object_key) {
    throw new Error(`Track ${track.title} has no original audio object to process.`);
  }

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "mbf-ffmpeg-"));
  try {
    const ext = path.extname(originalAsset.storage_objects.object_key) || ".wav";
    const localInput = path.join(tmpDir, `master${ext}`);
    console.log(`Downloading private master for "${track.title}"...`);
    await storage.download(originalAsset.storage_objects.object_key, localInput);

    const outDir = path.join(tmpDir, "out");
    const result = processLocalFile(localInput, outDir);

    const ym = new Date().toISOString().slice(0, 7);
    const streamObjId = crypto.randomUUID();
    const streamKey = `streaming-audio/${ym}/${streamObjId}-${track.slug}.mp3`;

    console.log(`Uploading optimized streaming MP3 to ${streamKey}...`);
    const uploadedBytes = await storage.upload(streamKey, result.streamingPath, "audio/mpeg");

    await supabase.from("storage_objects").insert({
      id: streamObjId,
      provider: storage.provider,
      bucket: storage.bucket,
      object_key: streamKey,
      prefix_category: "streaming_audio",
      mime_type: "audio/mpeg",
      size_bytes: uploadedBytes,
      is_public: true,
      status: "ready",
    });

    // Replace existing primary streaming asset if present
    await supabase
      .from("audio_assets")
      .update({ is_primary: false })
      .eq("track_id", track.id)
      .eq("asset_kind", "streaming");

    await supabase.from("audio_assets").insert({
      track_id: track.id,
      asset_kind: "streaming",
      storage_object_id: streamObjId,
      mime_type: "audio/mpeg",
      codec: "mp3",
      bitrate_kbps: 320,
      sample_rate_hz: result.summary.sampleRateHz > 48000 ? 48000 : result.summary.sampleRateHz,
      channels: 2,
      file_size_bytes: uploadedBytes,
      duration_seconds: result.summary.durationSeconds,
      lufs_integrated: result.summary.lufsIntegrated,
      true_peak_db: result.summary.truePeakDb,
      waveform_peaks: result.waveformPeaks,
      is_primary: true,
    });

    // Update original asset metadata as well
    await supabase
      .from("audio_assets")
      .update({
        duration_seconds: result.summary.durationSeconds,
        sample_rate_hz: result.summary.sampleRateHz,
        bitrate_kbps: result.summary.bitrateKbps,
        channels: result.summary.channels,
        codec: result.summary.codec,
        lufs_integrated: result.summary.lufsIntegrated,
        true_peak_db: result.summary.truePeakDb,
      })
      .eq("id", originalAsset.id);

    const trackPatch = {
      duration_seconds: result.summary.durationSeconds,
      status: track.status === "published" ? "published" : "ready",
    };

    if (!track.artwork_url && result.coverPath) {
      const artObjId = crypto.randomUUID();
      const artKey = `artwork/${ym}/${artObjId}-${track.slug}-cover.jpg`;
      const artBytes = await storage.upload(artKey, result.coverPath, "image/jpeg");
      await supabase.from("storage_objects").insert({
        id: artObjId,
        provider: storage.provider,
        bucket: storage.bucket,
        object_key: artKey,
        prefix_category: "artwork",
        mime_type: "image/jpeg",
        size_bytes: artBytes,
        is_public: true,
        status: "ready",
      });
      trackPatch.artwork_url = `/api/media/${artObjId}`;
      trackPatch.artwork_storage_object_id = artObjId;
    }

    await supabase.from("tracks").update(trackPatch).eq("id", track.id);
    console.log(`SUCCESS: "${track.title}" processed and marked ready.`);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

async function main() {
  assertFfmpegInstalled();
  const args = parseArgs(process.argv.slice(2));

  if (args.input) {
    const outDir = path.resolve(args.out || "./processed-output");
    const result = processLocalFile(path.resolve(args.input), outDir);
    console.log("Processed locally ->", outDir);
    console.log(JSON.stringify(result.summary, null, 2));
    return;
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) {
    console.error("ERROR: NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required.");
    process.exit(1);
  }

  const supabase = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });
  const storage = createStorageHelper();

  if (args["track-id"]) {
    await processRemoteTrack(supabase, storage, args["track-id"]);
    return;
  }

  if (args.pending) {
    const { data: pendingTracks } = await supabase
      .from("tracks")
      .select("id, title")
      .in("status", ["processing", "draft"]);

    for (const t of pendingTracks || []) {
      try {
        await processRemoteTrack(supabase, storage, t.id);
      } catch (err) {
        console.error(`Skipped "${t.title}": ${err.message}`);
      }
    }
    return;
  }

  console.log("Usage:");
  console.log("  npm run process-audio -- --input ./master.wav --out ./processed-output");
  console.log("  npm run process-audio -- --track-id <uuid>");
  console.log("  npm run process-audio -- --pending");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
