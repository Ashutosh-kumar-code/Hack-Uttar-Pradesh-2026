import { randomBytes } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { publicKeyOf } from "./seal.ts";

export const DATA_DIR = process.env.DATA_DIR || path.join(/* turbopackIgnore: true */ process.cwd(), "data");
const live = process.env.NODE_ENV === "production" && !process.env.ALLOW_LOCAL_DATA;

/** Deployments must set secrets. A local checkout makes its own and remembers them. */
function secret(name: "SIGNING_KEY" | "SESSION_SECRET"): string {
  const value = process.env[name];
  if (value) {
    if (!/^[0-9a-f]{64}$/i.test(value)) throw new Error(`${name} must be 64 hex characters. Run: npm run keys`);
    return value;
  }
  if (live) throw new Error(`${name} is not set`);
  const file = path.join(DATA_DIR, `${name.toLowerCase()}.txt`);
  mkdirSync(DATA_DIR, { recursive: true });
  try {
    writeFileSync(file, randomBytes(32).toString("hex"), { flag: "wx" });
  } catch {
    // already there
  }
  return readFileSync(file, "utf8").trim();
}

export const signingKey = () => secret("SIGNING_KEY");
export const sessionSecret = () => secret("SESSION_SECRET");
export const publicKey = () => publicKeyOf(signingKey());

export function verifier() {
  const { VERIFIER_NAME: name, VERIFIER_PIN: pin } = process.env;
  if (name && pin) return { name, pin, demo: false };
  if (live) throw new Error("VERIFIER_NAME and VERIFIER_PIN are not set");
  return { name: "डेमो बुनकर समिति", pin: "2468", demo: true };
}

export const hasServerSpeech = () => Boolean(process.env.GEMINI_API_KEY);
