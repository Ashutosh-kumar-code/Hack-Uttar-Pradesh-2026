import { z } from "zod";
import { publicKey, signingKey, verifier } from "@/lib/env.ts";
import { addEntry, fingerprint, sign } from "@/lib/seal.ts";
import { isVerifier, refuse, route } from "@/lib/server.ts";
import { BadInput, store } from "@/lib/store.ts";

// `seen` is the fingerprint of what was on the reviewer's screen.
const Body = z.object({ approve: z.boolean(), note: z.string().trim().max(300), seen: z.string() });

export const POST = route(async (req: Request, { params }: { params: Promise<{ code: string }> }) => {
  if (!(await isVerifier())) return refuse(401, "फिर से लॉगिन करें / Please sign in again");
  const body = Body.safeParse(await req.json().catch(() => null));
  if (!body.success) throw new BadInput("अधूरी जानकारी / Incomplete request");
  const { approve, note, seen } = body.data;
  if (!approve && !note) throw new BadInput("वापस भेजने की वजह लिखें / Write a reason for sending it back");

  const row = await store().get((await params).code);
  if (!row) return refuse(404, "नहीं मिला / Not found");
  const stale = () => refuse(409, "इसमें बदलाव हुआ है, पेज दोबारा खोलें / This changed while you were reading, reload the page");
  if (row.status !== "pending" || fingerprint(row) !== seen) return stale();

  const by = verifier().name;
  const at = new Date().toISOString();
  row.status = approve ? "verified" : "returned";
  row.entries = addEntry(row.entries, { type: row.status, at, by, note });
  if (approve) {
    row.approval = { by, at, signature: "", publicKey: publicKey() };
    row.approval.signature = sign(row, signingKey());
  }
  return (await store().replace(row, "pending")) ? Response.json({ status: row.status }) : stale();
});
