import { verifier } from "@/lib/env.ts";
import { endSession, limited, refuse, route, same, startSession } from "@/lib/server.ts";

export const POST = route(async (req: Request) => {
  if (await limited("pin", 8, 10)) return refuse(429, "बहुत बार गलत पिन। 10 मिनट बाद कोशिश करें / Too many tries, wait 10 minutes");
  const body = await req.json().catch(() => null);
  if (!same(String(body?.pin ?? ""), verifier().pin)) return refuse(401, "पिन सही नहीं है / Wrong PIN");
  await startSession();
  return Response.json({ ok: true });
});

export const DELETE = route(async () => {
  await endSession();
  return Response.json({ ok: true });
});
