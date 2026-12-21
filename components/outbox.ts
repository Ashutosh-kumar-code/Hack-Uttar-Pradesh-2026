// Finished passports wait here, on the phone, until the server has them.
import { codeFor } from "@/lib/code.ts";
import type { Draft } from "@/lib/types.ts";
import { Later, remember, send } from "./mine.ts";

export type Waiting = { token: string; code: string; draft: Draft; photo: Blob | null; voice: Blob | null; savedAt: number; problem: string };
export const CHANGED = "hunar:outbox";
const changed = () => dispatchEvent(new Event(CHANGED));

async function shelf<T>(mode: IDBTransactionMode, use: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await new Promise<IDBDatabase>((ok, no) => {
    const open = indexedDB.open("hunar", 1);
    open.onupgradeneeded = () => open.result.createObjectStore("outbox", { keyPath: "token" });
    open.onsuccess = () => ok(open.result);
    open.onerror = () => no(open.error);
  });
  try {
    return await new Promise<T>((ok, no) => {
      const tx = db.transaction("outbox", mode);
      const request = use(tx.objectStore("outbox"));
      tx.oncomplete = () => ok(request.result);
      tx.onerror = tx.onabort = () => no(tx.error);
    });
  } finally {
    db.close();
  }
}

export const waiting = async () => (await shelf<Waiting[]>("readonly", (s) => s.getAll())).sort((a, b) => b.savedAt - a.savedAt);
const put = (w: Waiting) => shelf("readwrite", (s) => s.put(w));
export async function discard(token: string) {
  await shelf("readwrite", (s) => s.delete(token));
  changed();
}

/** The token decides the tag number, so sending twice can never make two passports. */
export function pack(draft: Draft, photo: Blob | null, voice: Blob | null): Waiting {
  const token = Array.from(crypto.getRandomValues(new Uint8Array(24)), (b) => b.toString(16).padStart(2, "0")).join("");
  return { token, code: codeFor(token), draft, photo, voice, savedAt: Date.now(), problem: "" };
}

export async function deliver(w: Waiting) {
  const form = new FormData();
  form.set("draft", JSON.stringify(w.draft));
  if (w.photo) form.set("photo", w.photo);
  if (w.voice) form.set("voice", w.voice);
  await send("/api/passports", { method: "POST", body: form, headers: { "x-owner-token": w.token } });
  remember({ code: w.code, token: w.token });
}

export async function keep(w: Waiting) {
  await put(w);
  changed();
}

let running: Promise<boolean> | null = null;
/** Sends whatever is waiting, oldest first. Stops at the first sign of a bad connection, and says whether to try again. */
export function flush(): Promise<boolean> {
  return (running ??= (async () => {
    try {
      for (const w of (await waiting()).reverse()) {
        if (w.problem) continue;
        try {
          await deliver(w);
          await discard(w.token);
        } catch (e) {
          if (e instanceof Later) return true;
          await keep({ ...w, problem: (e as Error).message });
        }
      }
    } catch {
      // Storage is blocked in this browser, so nothing can be waiting.
    }
    return false;
  })().finally(() => (running = null)));
}
