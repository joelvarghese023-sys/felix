#!/usr/bin/env node
/**
 * musicbyfelix — Push Local Audio Files to GitHub Releases & Update Manifest
 *
 * Usage (PowerShell):
 *   $env:GITHUB_TOKEN="github_pat_..."
 *   $env:GITHUB_AUDIO_REPO="joelvarghese023-sys/felix"
 *   $env:GITHUB_AUDIO_TAG="audio-assets"
 *   npm run audio:push
 *
 * Options:
 *   --dir <folder>   Source audio folder (default: public/audio)
 *   --dry-run        Inspect & generate metadata without uploading to GitHub
 *
 * Why GitHub Releases instead of committing MP3s to git history?
 *  - Avoids bloating your repository history & clone size
 *  - Supports up to 2 GB per file (no 1 GB Git LFS free cap)
 *  - Works with BOTH private repos (via server-only GITHUB_AUDIO_TOKEN) and public repos
 */

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { spawnSync } from "node:child_process";

const ROOT = process.cwd();
const MANIFEST_PATH = path.resolve(ROOT, "src", "lib", "data", "audio-manifest.json");
const AUDIO_EXTS = new Set([".mp3", ".m4a", ".aac", ".wav", ".flac", ".ogg"]);

// Explicit filename -> canonical portfolio slug mapping for Felix's CV projects
const SLUG_OVERRIDES = {
  "01-innalekalil.mp3": "innalekalil",
  "02-ee-angaadi-kavalayil.mp3": "ee-angaadi-kavalayil",
  "03-theru-there.mp3": "theru-there",
  "04-thodakkam-mangalyam.mp3": "thodakkam-mangalyam",
  "05-ee-khalbitha.mp3": "ee-khalbita",
  "05-ee-khalbita.mp3": "ee-khalbita",
};

const TITLE_OVERRIDES = {
  innalekalil: "Innalekalil",
  "ee-angaadi-kavalayil": "Ee Angaadi Kavalayil",
  "theru-there": "Theru There",
  "thodakkam-mangalyam": "Thodakkam Mangalyam",
  "ee-khalbita": "Ee Khalbita",
};

function parseArgs(argv) {
  let dir = path.resolve(ROOT, "public", "audio");
  let dryRun = false;
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--dry-run") dryRun = true;
    else if (argv[i] === "--dir" && argv[i + 1]) {
      dir = path.resolve(ROOT, argv[++i]);
    }
  }
  return { dir, dryRun };
}

function toSlug(fileName) {
  if (SLUG_OVERRIDES[fileName.toLowerCase()]) {
    return SLUG_OVERRIDES[fileName.toLowerCase()];
  }
  const base = path.basename(fileName, path.extname(fileName));
  return base
    .toLowerCase()
    .replace(/^\d+[-_\s]*/, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

function toTitle(slug) {
  if (TITLE_OVERRIDES[slug]) return TITLE_OVERRIDES[slug];
  return slug
    .split("-")
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : ""))
    .join(" ");
}

function mimeFromExt(fileName) {
  const ext = path.extname(fileName).toLowerCase();
  if (ext === ".wav") return "audio/wav";
  if (ext === ".flac") return "audio/flac";
  if (ext === ".m4a") return "audio/mp4";
  if (ext === ".aac") return "audio/aac";
  if (ext === ".ogg") return "audio/ogg";
  return "audio/mpeg";
}

function sha256File(filePath) {
  const hash = crypto.createHash("sha256");
  hash.update(fs.readFileSync(filePath));
  return hash.digest("hex");
}

function probeDuration(filePath) {
  const res = spawnSync(
    "ffprobe",
    [
      "-v",
      "error",
      "-show_entries",
      "format=duration",
      "-of",
      "default=noprint_wrappers=1:nokey=1",
      filePath,
    ],
    { encoding: "utf8" }
  );
  if (res.status === 0) {
    const val = Number.parseFloat((res.stdout || "").trim());
    if (Number.isFinite(val) && val > 0) return Number(val.toFixed(2));
  }
  return null;
}

function computePeaks(filePath, bins = 240) {
  const res = spawnSync(
    "ffmpeg",
    ["-v", "error", "-i", filePath, "-ac", "1", "-ar", "8000", "-f", "s16le", "-"],
    { maxBuffer: 64 * 1024 * 1024 }
  );
  if (res.status !== 0 || !res.stdout || res.stdout.length < 4) return null;

  const buf = res.stdout;
  const totalSamples = Math.floor(buf.length / 2);
  const blockSize = Math.max(1, Math.floor(totalSamples / bins));
  const raw = [];
  let maxVal = 0.0001;

  for (let i = 0; i < bins; i++) {
    const start = i * blockSize;
    const end = Math.min(totalSamples, start + blockSize);
    let peak = 0;
    for (let s = start; s < end; s++) {
      const sample = Math.abs(buf.readInt16LE(s * 2)) / 32768;
      if (sample > peak) peak = sample;
    }
    raw.push(peak);
    if (peak > maxVal) maxVal = peak;
  }

  return raw.map((v) => Number(Math.max(0.04, Math.min(1, v / maxVal)).toFixed(3)));
}

async function ghFetch(url, token, options = {}) {
  const res = await fetch(url, {
    ...options,
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${token}`,
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "musicbyfelix-audio-uploader",
      ...(options.headers || {}),
    },
  });
  return res;
}

async function getOrCreateRelease(repo, tag, token) {
  const getRes = await ghFetch(
    `https://api.github.com/repos/${repo}/releases/tags/${encodeURIComponent(tag)}`,
    token
  );
  if (getRes.ok) return getRes.json();

  if (getRes.status === 404) {
    const createRes = await ghFetch(`https://api.github.com/repos/${repo}/releases`, token, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        tag_name: tag,
        name: "musicbyfelix Audio Library",
        body: "Managed audio streaming assets referenced by src/lib/data/audio-manifest.json.",
        draft: false,
        prerelease: false,
      }),
    });
    if (!createRes.ok) {
      throw new Error(`Failed to create GitHub Release '${tag}': ${createRes.status} ${await createRes.text()}`);
    }
    return createRes.json();
  }

  throw new Error(`Failed to fetch GitHub Release '${tag}': ${getRes.status} ${await getRes.text()}`);
}

async function main() {
  const { dir, dryRun } = parseArgs(process.argv.slice(2));
  const manifest = fs.existsSync(MANIFEST_PATH)
    ? JSON.parse(fs.readFileSync(MANIFEST_PATH, "utf8"))
    : { repo: "joelvarghese023-sys/felix", releaseTag: "audio-assets", tracks: {} };

  const repo = process.env.GITHUB_AUDIO_REPO || manifest.repo || "joelvarghese023-sys/felix";
  const tag = process.env.GITHUB_AUDIO_TAG || manifest.releaseTag || "audio-assets";
  const token = process.env.GITHUB_TOKEN || process.env.GITHUB_AUDIO_TOKEN || "";

  if (!fs.existsSync(dir)) {
    console.error(`Audio folder not found: ${dir}`);
    process.exit(1);
  }

  const files = fs
    .readdirSync(dir)
    .filter((f) => AUDIO_EXTS.has(path.extname(f).toLowerCase()))
    .sort();

  if (files.length === 0) {
    console.log(`No audio files found in ${dir}.`);
    return;
  }

  let release = null;
  const existingAssetsByName = new Map();

  if (!dryRun) {
    if (!token) {
      console.error(
        "Missing GITHUB_TOKEN. Set $env:GITHUB_TOKEN='github_pat_...' (Contents: Read & Write) or pass --dry-run."
      );
      process.exit(1);
    }
    release = await getOrCreateRelease(repo, tag, token);
    for (const a of release.assets || []) {
      existingAssetsByName.set(a.name, a);
    }
    console.log(`Target release: https://github.com/${repo}/releases/tag/${tag} (id: ${release.id})`);
  }

  for (const fileName of files) {
    const filePath = path.join(dir, fileName);
    const stat = fs.statSync(filePath);
    const slug = toSlug(fileName);
    const sha256 = sha256File(filePath);
    const prev = manifest.tracks[slug] || {};
    const unchanged = prev.sha256 === sha256 && prev.fileName === fileName;

    const durationSeconds = unchanged && prev.durationSeconds ? prev.durationSeconds : probeDuration(filePath) ?? prev.durationSeconds ?? 0;
    const waveformPeaks = unchanged && prev.waveformPeaks ? prev.waveformPeaks : computePeaks(filePath) ?? prev.waveformPeaks ?? null;

    let githubAssetId = prev.githubAssetId ?? null;
    let githubAssetUrl = prev.githubAssetUrl ?? null;

    if (!dryRun && release) {
      const existing = existingAssetsByName.get(fileName);
      if (existing && unchanged) {
        githubAssetId = existing.id;
        githubAssetUrl = existing.browser_download_url;
        console.log(`SKIP (unchanged): ${fileName} -> ${slug}`);
      } else {
        if (existing) {
          console.log(`REPLACING asset: ${fileName} (old id ${existing.id})`);
          await ghFetch(`https://api.github.com/repos/${repo}/releases/assets/${existing.id}`, token, {
            method: "DELETE",
          });
        }
        const uploadBase = release.upload_url.replace(/\{\?name,label\}$/, "");
        const uploadUrl = `${uploadBase}?name=${encodeURIComponent(fileName)}`;
        const mimeType = mimeFromExt(fileName);
        const body = fs.readFileSync(filePath);
        console.log(`UPLOADING: ${fileName} (${(stat.size / (1024 * 1024)).toFixed(2)} MB) -> ${slug}`);
        const upRes = await ghFetch(uploadUrl, token, {
          method: "POST",
          headers: {
            "Content-Type": mimeType,
            "Content-Length": String(body.length),
          },
          body,
        });
        if (!upRes.ok) {
          throw new Error(`Upload failed for ${fileName}: ${upRes.status} ${await upRes.text()}`);
        }
        const uploaded = await upRes.json();
        githubAssetId = uploaded.id;
        githubAssetUrl = uploaded.browser_download_url;
      }
    } else {
      console.log(`DRY RUN: ${fileName} -> slug='${slug}', size=${stat.size}B, dur=${durationSeconds}s`);
    }

    manifest.tracks[slug] = {
      fileName,
      title: prev.title || toTitle(slug),
      mimeType: mimeFromExt(fileName),
      sizeBytes: stat.size,
      durationSeconds,
      sha256,
      localPath: `/audio/${fileName}`,
      githubAssetId,
      githubAssetUrl,
      waveformPeaks,
    };
  }

  manifest.repo = repo;
  manifest.releaseTag = tag;
  manifest.updatedAt = new Date().toISOString();

  fs.mkdirSync(path.dirname(MANIFEST_PATH), { recursive: true });
  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2) + "\n", "utf8");
  console.log(`\nUpdated manifest: ${path.relative(ROOT, MANIFEST_PATH)}`);
  console.log("Next step: git add src/lib/data/audio-manifest.json && git commit -m \"chore: update audio manifest\" && git push");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
