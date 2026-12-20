import { addEntry, digest } from "@/lib/seal.ts";
import { limited, newCode, newOwnerToken, readDraft, refuse, route } from "@/lib/server.ts";
import { saveMedia, store } from "@/lib/store.ts";

export const POST = route(async (req: Request) => {
  if (await limited("create", 20, 60)) return refuse(429, "आज के लिए बहुत हो गए, बाद में जोड़ें / Too many at once, try later");
  const form = await req.formData();
  const draft = readDraft(form.get("draft"));
  const [photo, voice] = await Promise.all([saveMedia(form.get("photo"), "photo"), saveMedia(form.get("voice"), "voice")]);
  const at = new Date().toISOString();
  const code = newCode();
  const token = newOwnerToken();
  await store().insert({
    ...draft, code, status: "pending", createdAt: at, photo, voice,
    entries: addEntry([], { type: "created", at, by: draft.maker, note: "" }),
    approval: null, scans: 0, ownerHash: digest(token),
  });
  return Response.json({ code, token }, { status: 201 });
});
