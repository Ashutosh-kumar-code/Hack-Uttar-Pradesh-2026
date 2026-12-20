import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { T } from "@/components/lang.tsx";
import { readCode } from "@/lib/code.ts";
import { findPassport } from "@/lib/server.ts";

export const metadata: Metadata = { title: "टैग जांचें" };

export default async function Page({ searchParams }: { searchParams: Promise<{ code?: string | string[] }> }) {
  const { code } = await searchParams;
  const typed = typeof code === "string" ? code.slice(0, 40) : "";
  const wanted = readCode(typed);
  const found = wanted ? await findPassport(wanted) : null;
  if (found?.status === "verified") redirect(`/p/${found.code}`);

  return (
    <div className="page">
      <form className="pin" action="/find">
        <h1><T hi="टैग का नंबर जांचें" en="Check a tag number" /></h1>
        <p><T hi="QR फटा हो या कैमरा न चले, तो टैग पर सबसे नीचे छपा नंबर लिखें।" en="If the QR is torn or your camera will not scan it, type the number printed at the bottom of the tag." /></p>
        <label className="field">
          <span><T hi="टैग का नंबर" en="Tag number" /></span>
          <input name="code" required maxLength={40} defaultValue={typed} autoComplete="off" autoCapitalize="characters" spellCheck={false} />
        </label>
        {wanted && (
          <p className="error" role="alert">{found
            ? <T hi="यह नंबर दर्ज है, पर समिति की मुहर अभी नहीं लगी।" en="This number is on record, but the cooperative has not sealed it yet." />
            : <T hi="यह नंबर नहीं मिला। टैग से दोबारा मिलाएं। नंबर सही हो, तो विक्रेता से पूछें।" en="This number was not found. Check it against the tag. If it is correct, ask the seller." />}</p>
        )}
        <button className="btn"><T hi="पासपोर्ट खोलें" en="Open passport" /></button>
      </form>
    </div>
  );
}
