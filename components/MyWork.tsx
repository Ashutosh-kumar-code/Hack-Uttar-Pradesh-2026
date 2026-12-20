"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { fingerprint } from "@/lib/seal.ts";
import type { Passport } from "@/lib/types.ts";
import { T } from "./lang.tsx";
import { readMine, send } from "./mine.ts";
import { Weave } from "./Weave.tsx";

const STATUS = {
  pending: { hi: "समिति देख रही है", en: "With the cooperative" },
  returned: { hi: "सुधार चाहिए", en: "Needs a correction" },
  verified: { hi: "मंज़ूर", en: "Approved" },
};

export function MyWork() {
  const [items, setItems] = useState<Passport[] | null>(null);
  const [missed, setMissed] = useState(0);
  useEffect(() => {
    const mine = readMine();
    void Promise.allSettled(mine.map((m) => send<Passport>(`/api/passports/${m.code}`, { headers: { "x-owner-token": m.token } }))).then((all) => {
      setItems(all.flatMap((r) => (r.status === "fulfilled" ? [r.value] : [])));
      setMissed(all.filter((r) => r.status === "rejected").length);
    });
  }, []);
  if (!items) return <p><T hi="खुल रहा है…" en="Opening…" /></p>;
  return (
    <>
      {missed > 0 && <p className="error"><T hi={`${missed} पासपोर्ट अभी नहीं खुले। पेज दोबारा खोलें।`} en={`${missed} could not be loaded. Try reloading the page.`} /></p>}
      {!items.length && !missed && (
        <div className="empty">
          <p><T hi="इस फोन से अभी कोई पासपोर्ट नहीं बना।" en="No passports have been made on this phone yet." /></p>
          <Link className="btn" href="/new"><T hi="पहला पासपोर्ट बनाएं" en="Make the first one" /></Link>
        </div>
      )}
      <ul className="rows">
        {items.map((p) => (
          <li key={p.code}>
            {p.photo ? <img src={p.photo.url} alt="" /> : <Weave hash={fingerprint(p)} />}
            <div>
              <h2><T {...p.title} /></h2>
              <p className={`status ${p.status}`}><T {...STATUS[p.status]} /></p>
              {p.status === "returned" && <p>{p.entries.at(-1)?.note}</p>}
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
