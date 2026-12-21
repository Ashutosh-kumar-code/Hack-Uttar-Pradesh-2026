import { codeFor } from "@/lib/code.ts";
import { addEntry, digest } from "@/lib/seal.ts";
import { limited, owns, readDraft, refuse, route } from "@/lib/server.ts";
import { BadInput, saveMedia, store } from "@/lib/store.ts";

/** Safe to repeat: the same token always means the same passport. */
export const POST = route(async (req: Request) => {
  const token = req.headers.get("x-owner-token") ?? "";
  if (!/^[0-9a-f]{48}$/.test(token)) throw new BadInput("पेज दोबारा खोलकर भेजें / Reload the page and send again");
  const code = codeFor(token);
  const taken = async () => {
    const row = await store().get(code);
    if (!row) return null;
    return owns(req, row) ? Response.json({ code }) : refuse(409, "दोबारा भेजें / Please send it again");
  };
  const already = await taken();
  if (already) return already;

  if (await limited("create", 20, 60)) return refuse(429, "थोड़ी देर बाद भेजें / Too many at once, try later");
  const form = await req.formData();
  const draft = readDraft(form.get("draft"));
  const [photo, voice] = await Promise.all([saveMedia(form.get("photo"), "photo"), saveMedia(form.get("voice"), "voice")]);
  const at = new Date().toISOString();
  try {
    await store().insert({
      ...draft, code, status: "pending", createdAt: at, photo, voice,
      entries: addEntry([], { type: "created", at, by: draft.maker, note: "" }),
      approval: null, scans: 0, ownerHash: digest(token),
    });
  } catch (e) {
    // Two copies of the same request can race; the loser finds the winner's row.
    const winner = await taken();
    if (winner) return winner;
    throw e;
  }
  return Response.json({ code }, { status: 201 });
});
