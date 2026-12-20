import { createHmac, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";
import { z } from "zod";
import { CRAFTS, MATERIALS, TECHNIQUES } from "./crafts.ts";
import { DISTRICTS } from "./districts.ts";
import { sessionSecret, verifier } from "./env.ts";
import { samples } from "./samples.ts";
import { digest } from "./seal.ts";
import { BadInput, store, type Row } from "./store.ts";
import type { Passport } from "./types.ts";

const CODE = /^[A-Z0-9-]{4,12}$/;
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const newCode = () => Array.from({ length: 8 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
export const newOwnerToken = () => randomBytes(24).toString("base64url");

/** What anyone may see. Costs and ownership stay behind. */
export function toPublic({ ownerHash: _, ...p }: Row): Passport {
  return { ...p, materialCost: null };
}

export async function findPassport(code: string): Promise<Passport | null> {
  if (!CODE.test(code)) return null;
  const sample = samples().find((s) => s.code === code);
  if (sample) return sample;
  const row = await store().get(code);
  return row && toPublic(row);
}

export function owns(req: Request, row: Row) {
  const token = req.headers.get("x-owner-token");
  return Boolean(token) && same(digest(token!), row.ownerHash);
}

const key = (list: { key: string }[]) => z.string().refine((v) => v === "" || list.some((t) => t.key === v));
const text = (max: number) => z.string().trim().max(max);
const amount = (max: number) => z.number().int().min(0).max(max).nullable();
export const DraftShape = z.object({
  maker: text(60).min(2),
  craft: key(CRAFTS).refine(Boolean),
  district: key(DISTRICTS).refine(Boolean),
  material: key(MATERIALS),
  technique: key(TECHNIQUES),
  days: amount(2000),
  price: amount(10_000_000),
  materialCost: amount(10_000_000),
  title: z.object({ hi: text(120).min(2), en: text(120).min(2) }),
  story: z.object({ hi: text(1200), en: text(1200) }),
  transcript: text(3000),
});

export function readDraft(value: FormDataEntryValue | null) {
  try {
    return DraftShape.parse(JSON.parse(String(value)));
  } catch {
    throw new BadInput("नाम, सामान और ज़िला भरना ज़रूरी है / Name, craft and district are required");
  }
}

/** Wraps a route so expected problems read well and the rest stay private. */
export function route<A extends unknown[]>(fn: (...args: A) => Promise<Response>) {
  return async (...args: A) => {
    try {
      return await fn(...args);
    } catch (e) {
      if (e instanceof BadInput) return Response.json({ error: e.message }, { status: 400 });
      console.error(e);
      return Response.json({ error: "कुछ गड़बड़ हुई, दोबारा कोशिश करें / Something went wrong, please try again" }, { status: 500 });
    }
  };
}
export const refuse = (status: number, error: string) => Response.json({ error }, { status });

// Verifier session: a signed, expiring cookie.
const COOKIE = "hunar_verifier";
export const same = (a: string, b: string) => timingSafeEqual(Buffer.from(digest(a)), Buffer.from(digest(b)));
const mac = (expires: string) => createHmac("sha256", sessionSecret()).update(`${expires}|${verifier().pin}`).digest("hex");

export async function startSession() {
  const expires = String(Date.now() + 8 * 3600_000);
  (await cookies()).set(COOKIE, `${expires}.${mac(expires)}`, {
    httpOnly: true, sameSite: "strict", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 8 * 3600,
  });
}
export const endSession = async () => void (await cookies()).delete(COOKIE);
export async function isVerifier() {
  const [expires, tag] = ((await cookies()).get(COOKIE)?.value ?? "").split(".");
  return Boolean(expires && tag) && Number(expires) > Date.now() && same(tag, mac(expires));
}

// Per-instance limiter. Enough to stop guessing and accidental loops.
const hits = new Map<string, { n: number; reset: number }>();
export async function limited(name: string, max: number, minutes: number) {
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  const now = Date.now();
  if (hits.size > 5000) for (const [k, v] of hits) if (v.reset < now) hits.delete(k);
  const id = `${name}|${ip}`;
  const hit = hits.get(id);
  if (!hit || hit.reset < now) {
    hits.set(id, { n: 1, reset: now + minutes * 60_000 });
    return false;
  }
  return ++hit.n > max;
}

export async function siteUrl() {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  return `${h.get("x-forwarded-proto") ?? (/^(localhost|127\.|192\.168\.|10\.)/.test(host) ? "http" : "https")}://${host}`;
}
