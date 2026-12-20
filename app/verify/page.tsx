import type { Metadata } from "next";
import { Desk, PinForm } from "@/components/Reviewer.tsx";
import { verifier } from "@/lib/env.ts";
import { isVerifier, toPublic } from "@/lib/server.ts";
import { store } from "@/lib/store.ts";

export const metadata: Metadata = { title: "समिति" };
export default async function Page() {
  const signedIn = await isVerifier();
  const who = verifier();
  if (!signedIn) return <div className="page"><PinForm demoPin={who.demo ? who.pin : null} /></div>;
  return <div className="page"><Desk name={who.name} items={(await store().list("pending", 50)).map(toPublic)} /></div>;
}
