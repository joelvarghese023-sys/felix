#!/usr/bin/env node
/**
 * musicbyfelix — Orphaned & Expired Upload Cleanup CLI
 */
import fs from "node:fs";
import path from "node:path";
import { AwsClient } from "aws4fetch";
import { createClient } from "@supabase/supabase-js";

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const idx = trimmed.indexOf("=");
    if (idx <= 0) continue;
    const k = trimmed.slice(0, idx).trim();
    const v = trimmed.slice(idx + 1).trim().replace(/^["']|["']$/g, "");
    if (!process.env[k]) process.env[k] = v;
  }
}

loadEnvLocal();

async function main() {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    { auth: { persistSession: false } }
  );
  const endpoint = (process.env.S3_ENDPOINT || "").replace(/\/+$/, "");
  const bucket = process.env.S3_BUCKET;
  const s3 = new AwsClient({
    accessKeyId: process.env.S3_ACCESS_KEY_ID,
    secretAccessKey: process.env.S3_SECRET_ACCESS_KEY,
    service: "s3",
    region: process.env.S3_REGION || "auto",
  });

  const cutoff = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();
  const { data: orphaned } = await supabase
    .from("storage_objects")
    .select("id, object_key")
    .in("status", ["pending", "orphaned"])
    .lt("created_at", cutoff);

  for (const obj of orphaned || []) {
    const url = `${endpoint}/${bucket}/${obj.object_key.split("/").map(encodeURIComponent).join("/")}`;
    await s3.fetch(url, { method: "DELETE" }).catch(() => {});
    await supabase.from("storage_objects").update({ status: "deleted" }).eq("id", obj.id);
    console.log("Deleted orphaned object:", obj.object_key);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
