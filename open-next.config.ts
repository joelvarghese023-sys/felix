import { defineCloudflareConfig } from "@opennextjs/cloudflare";

export default defineCloudflareConfig({
  // Standard Cloudflare Workers runtime with Supabase Postgres backing all dynamic queries.
  // Optional: enable kvIncrementalCache if a Cloudflare KV namespace is bound in wrangler.jsonc.
});
