#!/usr/bin/env node
/**
 * musicbyfelix — Secure Producer Administrator Initialization CLI
 * Never stores hardcoded credentials. Reads password securely from stdin or ADMIN_PASSWORD env.
 *
 * Usage:
 *   npm run init-admin -- --email studio@yourdomain.com --name Felix
 */

import fs from "node:fs";
import path from "node:path";
import readline from "node:readline/promises";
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
  const argv = process.argv.slice(2);
  const args = {};
  for (let i = 0; i < argv.length; i += 2) {
    if (argv[i]?.startsWith("--")) args[argv[i].slice(2)] = argv[i + 1];
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) {
    console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.");
    process.exit(1);
  }

  const supabase = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });
  const { count } = await supabase
    .from("user_roles")
    .select("id", { count: "exact", head: true })
    .eq("role", "admin");

  if ((count || 0) > 0) {
    console.error("Refusing initialization: an administrator account already exists.");
    process.exit(1);
  }

  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const email = args.email || (await rl.question("Administrator Email: "));
  const name = args.name || (await rl.question("Display Name (e.g. Felix): ")) || "Felix";
  const password = process.env.ADMIN_PASSWORD || (await rl.question("Administrator Password (min 12 chars): "));
  rl.close();

  if (!email || !password || password.length < 12) {
    console.error("Valid email and password (>= 12 chars) required.");
    process.exit(1);
  }

  const { data: created, error } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { display_name: name },
  });

  if (error || !created.user) {
    console.error("Failed to create admin:", error?.message);
    process.exit(1);
  }

  await supabase.from("profiles").upsert({
    id: created.user.id,
    email,
    display_name: name,
  });

  await supabase.from("user_roles").upsert(
    {
      user_id: created.user.id,
      role: "admin",
      assigned_by: created.user.id,
    },
    { onConflict: "user_id" }
  );

  console.log(`Administrator account initialized for ${email}.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
