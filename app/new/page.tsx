import type { Metadata } from "next";
import { Maker } from "@/components/Maker.tsx";
import { hasServerSpeech } from "@/lib/env.ts";

export const metadata: Metadata = { title: "नया पासपोर्ट" };
export default function Page() {
  return <div className="page"><Maker serverSpeech={hasServerSpeech()} /></div>;
}
