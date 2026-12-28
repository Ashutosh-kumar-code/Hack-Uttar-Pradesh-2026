// Is this set of keys ready to deploy? Reads .env.local, prints names only, never values.
import { existsSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

const file = process.argv[2] ?? ".env.local";
if (existsSync(file)) process.loadEnvFile(file);
else console.log(`${file} not found, checking the current environment only.\n`);
const env = process.env;

let bad = 0;
const report = (ok, name, help) => {
  if (!ok) bad++;
  console.log(ok ? `  ok    ${name}` : `  FIX   ${name}\n        ${help}`);
  return ok;
};
const problem = (e) => e?.message || "no answer";

console.log("Secrets");
for (const name of ["SIGNING_KEY", "SESSION_SECRET"]) report(/^[0-9a-f]{64}$/i.test(env[name] ?? ""), name, "Run `npm run keys` and copy the line it prints.");
report(env.VERIFIER_NAME, "VERIFIER_NAME", "The cooperative's name, shown on every sealed passport.");
report((env.VERIFIER_PIN ?? "").length >= 6 && env.VERIFIER_PIN !== "123456", "VERIFIER_PIN", "Use at least 6 characters that are hard to guess.");

console.log("Address");
report(/^https:\/\/[^/]+\/?$/.test(env.NEXT_PUBLIC_SITE_URL ?? ""), "NEXT_PUBLIC_SITE_URL", "The full https:// address. It is printed inside every QR code.");

console.log("Supabase");
const url = report(/^https?:\/\/[^/]+\/?$/.test(env.SUPABASE_URL ?? ""), "SUPABASE_URL", "Copy the project URL from Supabase, without a path.");
// The public key (sb_publishable_…, or an old JWT with role "anon") cannot write past row level security.
const role = (k) => {
  try {
    return JSON.parse(Buffer.from(k.split(".")[1], "base64url").toString()).role;
  } catch {
    return "";
  }
};
const given = env.SUPABASE_SERVICE_ROLE_KEY ?? "";
const key = report(given && !given.startsWith("sb_publishable_") && role(given) !== "anon", "SUPABASE_SERVICE_ROLE_KEY",
  "Use the secret key (sb_secret_…, or the legacy service_role key), not the publishable or anon one.");
if (url && key) {
  const db = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
  const table = await db.from("passports").select("code, status, created_at, owner_hash, scans, data").limit(1);
  report(!table.error, "passports table", `Run supabase/schema.sql. (${problem(table.error)})`);
  // Only the service role may call this, so it also catches a public key pasted by mistake.
  const scan = await db.rpc("count_scan", { p_code: "" });
  report(!scan.error, "count_scan function", `Run supabase/schema.sql, and check the key is the server-side one. (${problem(scan.error)})`);
  const bucket = await db.storage.getBucket("media");
  report(bucket.data?.public, "public media bucket", `Run supabase/schema.sql. (${bucket.data ? "it exists but is private" : problem(bucket.error)})`);
}

console.log("Speech");
if (!env.GEMINI_API_KEY) console.log("  --    GEMINI_API_KEY not set, the browser will do the listening");
else {
  const model = env.GEMINI_MODEL || "gemini-flash-latest";
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}`, { headers: { "x-goog-api-key": env.GEMINI_API_KEY }, signal: AbortSignal.timeout(15_000) }).catch(() => null);
  report(res?.ok, `Gemini model ${model}`, `The key or model name was refused. (${res?.status ?? "no answer"})`);
}

console.log(bad ? `\n${bad} to fix before deploying.` : "\nReady to deploy.");
process.exitCode = bad ? 1 : 0;
