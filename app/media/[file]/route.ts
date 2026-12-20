import { readFile } from "node:fs/promises";
import path from "node:path";
import { DATA_DIR } from "@/lib/env.ts";

const TYPES: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp", webm: "audio/webm", m4a: "audio/mp4", ogg: "audio/ogg" };

// Local development only. Deployments serve media from Supabase Storage.
export async function GET(_req: Request, { params }: { params: Promise<{ file: string }> }) {
  const name = (await params).file;
  const ext = /^[0-9a-f]{64}\.(\w+)$/.exec(name)?.[1];
  if (!ext || !TYPES[ext]) return new Response(null, { status: 404 });
  try {
    const bytes = await readFile(path.join(DATA_DIR, "media", name));
    return new Response(new Uint8Array(bytes), { headers: { "content-type": TYPES[ext], "cache-control": "public, max-age=31536000, immutable" } });
  } catch {
    return new Response(null, { status: 404 });
  }
}
