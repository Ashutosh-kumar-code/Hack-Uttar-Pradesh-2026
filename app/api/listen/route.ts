import { hasServerSpeech } from "@/lib/env.ts";
import { limited, refuse, route } from "@/lib/server.ts";
import { draftFrom, listen } from "@/lib/speech.ts";
import { BadInput } from "@/lib/store.ts";

export const maxDuration = 60;

export const POST = route(async (req: Request) => {
  if (await limited("listen", 30, 10)) return refuse(429, "थोड़ी देर बाद कोशिश करें / Please wait a little and retry");
  const form = await req.formData();
  const text = String(form.get("text") ?? "").trim();
  if (text) {
    if (text.length > 3000) throw new BadInput("बात बहुत लंबी है / That is too long");
    return Response.json(draftFrom(text));
  }
  const audio = form.get("audio");
  if (!(audio instanceof File) || !audio.size || audio.size > 2_000_000) throw new BadInput("आवाज़ नहीं मिली / No recording received");
  if (!hasServerSpeech()) throw new BadInput("आवाज़ समझ नहीं आई, नीचे लिख दें / Could not hear that, please type it below");
  const base64 = Buffer.from(await audio.arrayBuffer()).toString("base64");
  return Response.json(await listen({ base64, type: audio.type.split(";")[0] || "audio/webm" }));
});
