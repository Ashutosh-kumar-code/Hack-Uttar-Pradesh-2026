import { fold } from "./parse.ts";
import { digest } from "./seal.ts";

// No 0, 1, I, L or O: they look alike on a printed tag.
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

/** The tag number belonging to a maker's secret token. Works offline, reveals nothing about the token. */
export const codeFor = (token: string) =>
  digest(`tag:${token}`).slice(0, 32).match(/.{4}/g)!.map((h) => ALPHABET[parseInt(h, 16) % ALPHABET.length]).join("");

/** Reads a tag number the way people type it: spaces, dashes, small letters, Hindi digits. */
export function readCode(typed: string): string {
  const code = fold(typed).toUpperCase().replace(/[\s\u2010-\u2015_]+/g, "-").replace(/^-+|-+$/g, "");
  // Printed numbers have no dash; only the samples do.
  return code.startsWith("NAMUNA") ? code.replace(/^NAMUNA-?/, "NAMUNA-") : code.replaceAll("-", "");
}
