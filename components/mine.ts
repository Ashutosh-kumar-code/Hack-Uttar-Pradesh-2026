// The maker has no account. This phone remembers the key to each of their records.
const KEY = "hunar.mine";
export type Mine = { code: string; token: string };
export function readMine(): Mine[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]");
  } catch {
    return [];
  }
}
export const remember = (m: Mine) => localStorage.setItem(KEY, JSON.stringify([m, ...readMine().filter((x) => x.code !== m.code)]));
export const tokenFor = (code: string) => readMine().find((m) => m.code === code)?.token ?? "";

/** Nothing is wrong with what was sent; the network or server is not ready for it. */
export class Later extends Error {}

export async function send<R>(url: string, init?: RequestInit): Promise<R> {
  let res: Response;
  try {
    res = await fetch(url, init);
  } catch {
    throw new Later("नेटवर्क नहीं मिला, आपका काम यहीं रखा है / No network. Your work is still here");
  }
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const Kind = res.status === 429 || res.status >= 500 ? Later : Error;
    throw new Kind(body.error ?? "कुछ गड़बड़ हुई / Something went wrong");
  }
  return body;
}
