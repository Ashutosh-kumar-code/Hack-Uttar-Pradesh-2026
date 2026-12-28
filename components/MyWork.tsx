"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { scriptOf } from "@/lib/aloud.ts";
import { digest, fingerprint } from "@/lib/seal.ts";
import type { Passport } from "@/lib/types.ts";
import { T } from "./lang.tsx";
import { readMine, send } from "./mine.ts";
import { CHANGED, discard, flush, keep, waiting, type Waiting } from "./outbox.ts";
import { Speak } from "./Speak.tsx";
import { Weave } from "./Weave.tsx";

const STATUS = {
  pending: { hi: "समिति देख रही है", en: "With the cooperative" },
  returned: { hi: "सुधार चाहिए", en: "Needs a correction" },
  verified: { hi: "मंज़ूर", en: "Approved" },
};

const Note = ({ text }: { text: string }) => (
  <>
    <p>{text}</p>
    <div className="listen-row"><Speak text={text} lang={scriptOf(text)} label={{ hi: "समिति की बात सुनें", en: "Hear the note" }} /></div>
  </>
);

export function MyWork() {
  const [items, setItems] = useState<Passport[] | null>(null);
  const [missed, setMissed] = useState(0);
  const [held, setHeld] = useState<Waiting[]>([]);
  useEffect(() => {
    const load = () => {
      void waiting().then(setHeld, () => {});
      const mine = readMine();
      void Promise.allSettled(mine.map((m) => send<Passport>(`/api/passports/${m.code}`, { headers: { "x-owner-token": m.token } }))).then((all) => {
        setItems(all.flatMap((r) => (r.status === "fulfilled" ? [r.value] : [])));
        setMissed(all.filter((r) => r.status === "rejected").length);
      });
    };
    load();
    addEventListener(CHANGED, load);
    return () => removeEventListener(CHANGED, load);
  }, []);
  if (!items) return <p><T hi="खुल रहा है…" en="Opening…" /></p>;
  return (
    <>
      {missed > 0 && <p className="error"><T hi={`${missed} पासपोर्ट अभी नहीं खुले। पेज दोबारा खोलें।`} en={`${missed} could not be loaded. Try reloading the page.`} /></p>}
      {!items.length && !missed && !held.length && (
        <div className="empty">
          <p><T hi="इस फोन से अभी कोई पासपोर्ट नहीं बना।" en="No passports have been made on this phone yet." /></p>
          <Link className="btn" href="/new"><T hi="पहला पासपोर्ट बनाएं" en="Make the first one" /></Link>
        </div>
      )}
      <ul className="rows">
        {held.map((w) => (
          <li key={w.token}>
            <Weave hash={digest(w.code)} craft={w.draft.craft} />
            <div>
              <h2><T {...w.draft.title} /></h2>
              {w.problem
                ? <p className="status returned">{w.problem}</p>
                : <p className="status"><T hi="फोन में रखा है, नेटवर्क आते ही जाएगा" en="On this phone, will go when the network returns" /></p>}
            </div>
            <div className="row-links">
              <button className="plain" onClick={() => void keep({ ...w, problem: "" }).then(flush)}><T hi="अभी भेजें" en="Send now" /></button>
              {w.problem && <button className="plain" onClick={() => confirm("यह फोन से हट जाएगा। / This will be removed from the phone.") && void discard(w.token)}><T hi="हटाएं" en="Remove" /></button>}
            </div>
          </li>
        ))}
        {items.map((p) => (
          <li key={p.code}>
            {p.photo ? <img src={p.photo.url} alt="" /> : <Weave hash={fingerprint(p)} craft={p.craft} />}
            <div>
              <h2><T {...p.title} /></h2>
              <p className={`status ${p.status}`}><T {...STATUS[p.status]} /></p>
              {p.status === "returned" && <Note text={p.entries.at(-1)?.note ?? ""} />}
            </div>
            <div className="row-links">
              {p.status === "verified"
                ? <><Link href={`/p/${p.code}`}><T hi="पासपोर्ट खोलें" en="Open passport" /></Link><Link href={`/p/${p.code}/tag`}><T hi="टैग छापें" en="Print tag" /></Link></>
                : <Link href={`/edit/${p.code}`}><T hi="सुधारें" en="Correct it" /></Link>}
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
