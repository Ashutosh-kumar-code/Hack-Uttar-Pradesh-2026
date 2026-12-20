// Runs on the server (signing) and in the buyer's browser (checking).
import { ed25519 } from "@noble/curves/ed25519.js";
import { sha256 } from "@noble/hashes/sha2.js";
import { bytesToHex, hexToBytes, utf8ToBytes } from "@noble/hashes/utils.js";
import type { Entry, Passport } from "./types.ts";

export const digest = (data: string | Uint8Array) => bytesToHex(sha256(typeof data === "string" ? utf8ToBytes(data) : data));

const FIRST = "0".repeat(64);
const entryHash = (e: Omit<Entry, "hash">) => digest(JSON.stringify([e.prev, e.type, e.at, e.by, e.note]));

export function addEntry(log: Entry[], e: Pick<Entry, "type" | "at" | "by" | "note">): Entry[] {
  const next = { ...e, prev: log.at(-1)?.hash ?? FIRST };
  return [...log, { ...next, hash: entryHash(next) }];
}

export const logIntact = (log: Entry[]) =>
  log.every((e, i) => e.prev === (i ? log[i - 1].hash : FIRST) && e.hash === entryHash(e));

type Sealed = Omit<Passport, "scans" | "status" | "materialCost" | "sample">;

/** Every fact a buyer sees, in a fixed order. This exact string is what gets signed. */
export function recordText(p: Sealed): string {
  return JSON.stringify([
    "hunar-1", p.code, p.maker, p.craft, p.district, p.material, p.technique, p.days, p.price,
    p.title.hi, p.title.en, p.story.hi, p.story.en, p.transcript,
    p.photo?.hash ?? null, p.voice?.hash ?? null,
    p.entries.at(-1)?.hash ?? null, p.approval?.by ?? null, p.approval?.at ?? null,
  ]);
}

export const fingerprint = (p: Sealed) => digest(recordText(p));
export const publicKeyOf = (secretHex: string) => bytesToHex(ed25519.getPublicKey(hexToBytes(secretHex)));
export const sign = (p: Sealed, secretHex: string) => bytesToHex(ed25519.sign(utf8ToBytes(recordText(p)), hexToBytes(secretHex)));

export function sealValid(p: Sealed, publicKey: string): boolean {
  if (!p.approval || p.approval.publicKey !== publicKey) return false;
  try {
    return logIntact(p.entries) && ed25519.verify(hexToBytes(p.approval.signature), utf8ToBytes(recordText(p)), hexToBytes(publicKey));
  } catch {
    return false;
  }
}
