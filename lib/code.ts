import { fold } from "./parse.ts";

/** Reads a tag number the way people type it: spaces, dashes, small letters, Hindi digits. */
export function readCode(typed: string): string {
  const code = fold(typed).toUpperCase().replace(/[\s\u2010-\u2015_]+/g, "-").replace(/^-+|-+$/g, "");
  // Printed numbers have no dash; only the samples do.
  return code.startsWith("NAMUNA") ? code.replace(/^NAMUNA-?/, "NAMUNA-") : code.replaceAll("-", "");
}
