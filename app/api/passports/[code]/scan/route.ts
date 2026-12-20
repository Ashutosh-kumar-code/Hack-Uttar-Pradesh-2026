import { limited, route } from "@/lib/server.ts";
import { store } from "@/lib/store.ts";

export const POST = route(async (_req: Request, { params }: { params: Promise<{ code: string }> }) => {
  if (await limited("scan", 60, 10)) return Response.json({ scans: null });
  return Response.json({ scans: await store().scan((await params).code) });
});
