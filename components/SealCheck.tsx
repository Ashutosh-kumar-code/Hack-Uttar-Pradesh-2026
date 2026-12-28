"use client";
import { useEffect, useState } from "react";
import { digest, fingerprint, sealValid } from "@/lib/seal.ts";
import type { Both, Passport } from "@/lib/types.ts";
import { T } from "./lang.tsx";
import { Weave } from "./Weave.tsx";

/** Re-checks the signature on the buyer's own device, files included. */
export function SealCheck({ p, publicKey }: { p: Passport; publicKey: string }) {
  const [files, setFiles] = useState<"checking" | "same" | "changed" | "unread">("checking");
  const [seal, setSeal] = useState<boolean | null>(null);
  const [fake, setFake] = useState(false);

  useEffect(() => {
    setSeal(sealValid(p, publicKey));
    const matches = async (m: { url: string; hash: string } | null) => {
      if (!m) return true;
      const res = await fetch(m.url);
      if (!res.ok) throw new Error(String(res.status));
      return digest(new Uint8Array(await res.arrayBuffer())) === m.hash;
    };
    Promise.all([matches(p.photo), matches(p.voice)]).then((all) => setFiles(all.every(Boolean) ? "same" : "changed"), () => setFiles("unread"));
    if (!p.sample && !sessionStorage.getItem(`seen.${p.code}`)) {
      sessionStorage.setItem(`seen.${p.code}`, "1");
      void fetch(`/api/passports/${p.code}/scan`, { method: "POST" }).catch(() => {});
    }
  }, [p, publicKey]);

  const shown = fake ? { ...p, days: (p.days ?? 0) + 1 } : p;
  const valid = seal === null ? null : (fake ? sealValid(shown, publicKey) : seal) && files !== "changed";
  const waiting = valid === null || (valid && files === "checking");
  return (
    <section className={`seal ${waiting ? "" : valid ? "good" : "bad"}`}>
      <Weave hash={fingerprint(shown)} craft={shown.craft} animate />
      <div>
        <h2 aria-live="polite">{waiting ? <T hi="मुहर जांच रहे हैं…" en="Checking the seal…" />
          : valid ? <T hi="मुहर सही है" en="The seal is intact" /> : <T hi="मुहर टूट गई" en="The seal is broken" />}</h2>
        <p>{waiting ? null : valid
          ? <T hi="यह जांच अभी आपके फोन पर हुई। मंज़ूरी के बाद इस जानकारी में कुछ नहीं बदला।" en="Your own phone just checked this. Nothing in the record has changed since it was approved." />
          : fake
            ? <T hi={`हमने सिर्फ दिन ${p.days ?? 0} से ${shown.days} किए। मुहर भी टूटी और बूटा भी बदल गया।`} en={`We only changed the days from ${p.days ?? 0} to ${shown.days}. The seal broke and the motif changed with it.`} />
            : <T hi="यह जानकारी मंज़ूर हुई जानकारी से मेल नहीं खाती। इस पर भरोसा न करें।" en="This record does not match what was approved. Do not rely on it." />}</p>
        {files === "unread" && <p className="small"><T hi="फोटो या आवाज़ की फाइल जांची नहीं जा सकी।" en="The photo or voice file could not be checked." /></p>}
        {seal && files !== "changed" && (
          <button className="plain" onClick={() => setFake(!fake)}>{fake ? <T hi="असली जानकारी पर लौटें" en="Put the real record back" /> : <T hi="छेड़छाड़ करके देखें" en="Try tampering with it" />}</button>
        )}
      </div>
    </section>
  );
}

export function Share({ url, title }: { url: string; title: Both }) {
  const [copied, setCopied] = useState(false);
  const text = `${title.hi} / ${title.en}\n${url}`;
  return (
    <div className="actions">
      <a className="btn" href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer"><T hi="WhatsApp पर भेजें" en="Share on WhatsApp" /></a>
      <button className="plain" onClick={async () => {
        try {
          await navigator.clipboard.writeText(url);
          setCopied(true);
        } catch {
          prompt("", url);
        }
      }}>
        {copied ? <T hi="लिंक कॉपी हो गया" en="Link copied" /> : <T hi="लिंक कॉपी करें" en="Copy link" />}
      </button>
    </div>
  );
}

export const PrintButton = () => <button className="btn" onClick={() => print()}><T hi="छापें" en="Print" /></button>;
