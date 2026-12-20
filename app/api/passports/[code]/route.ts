import { addEntry } from "@/lib/seal.ts";
import { owns, readDraft, refuse, route } from "@/lib/server.ts";
import { saveMedia, store } from "@/lib/store.ts";

type Ctx = { params: Promise<{ code: string }> };
const notYours = () => refuse(404, "यह पासपोर्ट इस फोन पर नहीं मिला / Not found on this phone");

export const GET = route(async (req: Request, { params }: Ctx) => {
  const row = await store().get((await params).code);
  if (!row || !owns(req, row)) return notYours();
  const { ownerHash: _, ...mine } = row;
  return Response.json(mine);
});

/** The maker may correct a record until it is signed. */
export const PUT = route(async (req: Request, { params }: Ctx) => {
  const row = await store().get((await params).code);
  if (!row || !owns(req, row)) return notYours();
  if (row.status === "verified") return refuse(409, "मुहर लगने के बाद बदलाव नहीं होता / A sealed passport cannot change");
  const form = await req.formData();
  const draft = readDraft(form.get("draft"));
  const [photo, voice] = await Promise.all([saveMedia(form.get("photo"), "photo"), saveMedia(form.get("voice"), "voice")]);
  const saved = await store().replace({
    ...row, ...draft, photo: photo ?? row.photo, voice: voice ?? row.voice, status: "pending",
    entries: addEntry(row.entries, { type: "edited", at: new Date().toISOString(), by: draft.maker, note: "" }),
  }, row.status);
  return saved ? Response.json({ code: row.code }) : refuse(409, "अभी-अभी इसमें बदलाव हुआ है, पेज दोबारा खोलें / It just changed, reopen the page");
});
