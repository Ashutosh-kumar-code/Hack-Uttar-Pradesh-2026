import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { DATA_DIR } from "./env.ts";
import type { Media, Passport, Status } from "./types.ts";
import { digest } from "./seal.ts";

export type Row = Passport & { ownerHash: string };

interface Store {
  get(code: string): Promise<Row | null>;
  list(status: Status, limit: number): Promise<Row[]>;
  insert(row: Row): Promise<void>;
  /** Saves only if the row is still in `from`, so two people cannot decide at once. */
  replace(row: Row, from: Status): Promise<boolean>;
  scan(code: string): Promise<number | null>;
  saveFile(name: string, bytes: Uint8Array, type: string): Promise<string>;
}

function supabaseStore(db: SupabaseClient): Store {
  type Record = { code: string; status: Status; created_at: string; owner_hash: string; scans: number; data: Omit<Row, "ownerHash"> };
  const pack = ({ ownerHash, scans, ...data }: Row) =>
    ({ code: data.code, status: data.status, created_at: data.createdAt, owner_hash: ownerHash, data });
  const unpack = (r: Record): Row => ({ ...r.data, scans: r.scans, ownerHash: r.owner_hash });
  const fail = (e: { message: string } | null) => {
    if (e) throw new Error(`Supabase: ${e.message}`);
  };
  return {
    async get(code) {
      const { data, error } = await db.from("passports").select().eq("code", code).maybeSingle();
      fail(error);
      return data ? unpack(data as Record) : null;
    },
    async list(status, limit) {
      const { data, error } = await db.from("passports").select().eq("status", status).order("created_at", { ascending: false }).limit(limit);
      fail(error);
      return (data as Record[]).map(unpack);
    },
    async insert(row) {
      fail((await db.from("passports").insert(pack(row))).error);
    },
    async replace(row, from) {
      const { data, error } = await db.from("passports").update(pack(row)).eq("code", row.code).eq("status", from).select("code");
      fail(error);
      return data!.length === 1;
    },
    async scan(code) {
      const { data, error } = await db.rpc("count_scan", { p_code: code });
      fail(error);
      return data as number | null;
    },
    async saveFile(name, bytes, type) {
      const bucket = db.storage.from("media");
      fail((await bucket.upload(name, bytes, { contentType: type, upsert: true, cacheControl: "31536000" })).error);
      return bucket.getPublicUrl(name).data.publicUrl;
    },
  };
}

function fileStore(): Store {
  const file = path.join(DATA_DIR, "passports.json");
  let queue: Promise<unknown> = Promise.resolve();
  const read = async (): Promise<Row[]> => {
    try {
      return JSON.parse(await readFile(file, "utf8"));
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === "ENOENT") return [];
      throw e;
    }
  };
  // One writer at a time, and a rename so a crash never leaves half a file.
  const change = <T>(fn: (rows: Row[]) => T): Promise<T> => {
    const run = queue.then(async () => {
      const rows = await read();
      const result = fn(rows);
      await mkdir(DATA_DIR, { recursive: true });
      await writeFile(`${file}.tmp`, JSON.stringify(rows, null, 1));
      await rename(`${file}.tmp`, file);
      return result;
    });
    queue = run.catch(() => {});
    return run;
  };
  return {
    get: async (code) => (await read()).find((r) => r.code === code) ?? null,
    list: async (status, limit) =>
      (await read()).filter((r) => r.status === status).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, limit),
    insert: (row) =>
      change((rows) => {
        if (rows.some((r) => r.code === row.code)) throw new Error(`${row.code} already exists`);
        rows.push(row);
      }),
    replace: (row, from) =>
      change((rows) => {
        const i = rows.findIndex((r) => r.code === row.code && r.status === from);
        if (i < 0) return false;
        rows[i] = { ...row, scans: rows[i].scans };
        return true;
      }),
    scan: (code) =>
      change((rows) => {
        const row = rows.find((r) => r.code === code && r.status === "verified");
        return row ? ++row.scans : null;
      }),
    async saveFile(name, bytes) {
      await mkdir(path.join(DATA_DIR, "media"), { recursive: true });
      await writeFile(path.join(DATA_DIR, "media", name), bytes);
      return `/media/${name}`;
    },
  };
}

// Route bundles each load this module, so the writer queue has to be shared.
const shared = globalThis as unknown as { hunarStore?: Store };
export function store(): Store {
  if (shared.hunarStore) return shared.hunarStore;
  const { SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: key } = process.env;
  if (!(url && key) && process.env.VERCEL) throw new Error("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are not set");
  return (shared.hunarStore = url && key ? supabaseStore(createClient(url, key, { auth: { persistSession: false } })) : fileStore());
}

const starts = (b: Uint8Array, text: string, at = 0) => [...text].every((c, i) => b[at + i] === c.charCodeAt(0));
/** Trust the bytes, not the file name or the header the browser sent. */
function sniff(b: Uint8Array): { ext: string; type: string; kind: "photo" | "voice" } | null {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { ext: "jpg", type: "image/jpeg", kind: "photo" };
  if (b[0] === 0x89 && starts(b, "PNG", 1)) return { ext: "png", type: "image/png", kind: "photo" };
  if (starts(b, "RIFF") && starts(b, "WEBP", 8)) return { ext: "webp", type: "image/webp", kind: "photo" };
  if (b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) return { ext: "webm", type: "audio/webm", kind: "voice" };
  if (starts(b, "ftyp", 4)) return { ext: "m4a", type: "audio/mp4", kind: "voice" };
  if (starts(b, "OggS")) return { ext: "ogg", type: "audio/ogg", kind: "voice" };
  return null;
}

export async function saveMedia(file: FormDataEntryValue | null, kind: "photo" | "voice"): Promise<Media | null> {
  if (!(file instanceof File) || !file.size) return null;
  if (file.size > 2_000_000) throw new BadInput("फाइल 2 MB से बड़ी है / File is larger than 2 MB");
  const bytes = new Uint8Array(await file.arrayBuffer());
  const found = sniff(bytes);
  if (found?.kind !== kind) throw new BadInput("यह फाइल नहीं चलेगी / This file type is not supported");
  const hash = digest(bytes);
  return { hash, url: await store().saveFile(`${hash}.${found.ext}`, bytes, found.type) };
}

export class BadInput extends Error {}
