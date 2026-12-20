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
export const remember = (m: Mine) => localStorage.setItem(KEY, JSON.stringify([m, ...readMine()]));
export const tokenFor = (code: string) => readMine().find((m) => m.code === code)?.token ?? "";

export async function send<R>(url: string, init?: RequestInit): Promise<R> {
  let res: Response;
  try {
    res = await fetch(url, init);
  } catch {
    throw new Error("नेटवर्क नहीं मिला, आपका काम यहीं रखा है / No network. Your work is still here");
  }
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error ?? "कुछ गड़बड़ हुई / Something went wrong");
  return body;
}
