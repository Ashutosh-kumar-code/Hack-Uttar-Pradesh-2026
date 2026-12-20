import type { Metadata } from "next";
import { Maker } from "@/components/Maker.tsx";
import { hasServerSpeech } from "@/lib/env.ts";

export const metadata: Metadata = { title: "सुधार" };
export default async function Page({ params }: { params: Promise<{ code: string }> }) {
  return <div className="page"><Maker serverSpeech={hasServerSpeech()} edit={(await params).code} /></div>;
}
