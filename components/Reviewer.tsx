"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { runChecks } from "@/lib/checks.ts";
import { craftOf, materialOf, techniqueOf } from "@/lib/crafts.ts";
import { districtOf } from "@/lib/districts.ts";
import { fingerprint } from "@/lib/seal.ts";
import type { Passport } from "@/lib/types.ts";
import { Name, T } from "./lang.tsx";
import { send } from "./mine.ts";
import { Weave } from "./Weave.tsx";

const json = (body: unknown): RequestInit => ({ method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });

export function PinForm({ demoPin }: { demoPin: string | null }) {
  const router = useRouter();
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  return (
    <form className="pin" onSubmit={async (e) => {
      e.preventDefault();
      try {
        await send("/api/session", json({ pin }));
        router.refresh();
      } catch (err) {
        setError((err as Error).message);
      }
    }}>
      <h1><T hi="समिति का प्रवेश" en="Reviewer sign in" /></h1>
      <label className="field"><span><T hi="समिति का पिन" en="Cooperative PIN" /></span>
        <input type="password" autoComplete="current-password" required value={pin} onChange={(e) => setPin(e.target.value)} /></label>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="btn"><T hi="अंदर आएं" en="Sign in" /></button>
      {demoPin && <p className="small"><T hi={`लोकल डेमो का पिन: ${demoPin}`} en={`Local demo PIN: ${demoPin}`} /></p>}
    </form>
  );
}

function Case({ p, onSettled }: { p: Passport; onSettled: () => void }) {
  const [note, setNote] = useState("");
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const decide = async (approve: boolean) => {
    setBusy(true);
    setError("");
    try {
      await send(`/api/passports/${p.code}/decision`, json({ approve, note: approve ? "" : note, seen: fingerprint(p) }));
      onSettled();
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };
  const facts = [craftOf(p.craft), materialOf(p.material), techniqueOf(p.technique), districtOf(p.district)].filter((f) => f !== undefined);
  return (
    <article className="case">
      <div className="case-photo">{p.photo ? <img src={p.photo.url} alt={p.title.en} /> : <Weave hash={fingerprint(p)} craft={p.craft} />}</div>
      <div>
        <h2><T {...p.title} /></h2>
        <p><b><Name name={p.maker} /></b>{facts.map((f) => <span key={f.key}>, <T hi={f.hi} en={f.en} /></span>)}{p.price ? `, ₹${p.price.toLocaleString("en-IN")}` : ""}</p>
        <p><T {...p.story} /></p>
        {p.transcript && <blockquote lang="hi">{p.transcript}</blockquote>}
        {p.voice && <audio controls preload="none" src={p.voice.url} />}
        <ul className="checks">{runChecks(p).map((c, i) => <li key={i} className={c.ok ? "ok" : "ask"}><T {...c.text} /></li>)}</ul>
        {asking && (
          <label className="field"><span><T hi="क्या ठीक करना है? यह नोट रिकॉर्ड में रहेगा।" en="What needs fixing? This note stays in the record." /></span>
            <textarea rows={2} maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} autoFocus /></label>
        )}
        {error && <p className="error" role="alert">{error}</p>}
        <div className="actions">
          {asking ? (
            <>
              <button className="btn" disabled={busy || !note.trim()} onClick={() => decide(false)}><T hi="वापस भेजें" en="Send back" /></button>
              <button className="plain" onClick={() => setAsking(false)}><T hi="रहने दें" en="Cancel" /></button>
            </>
          ) : (
            <>
              <button className="btn" disabled={busy} onClick={() => decide(true)}><T hi="मंज़ूर, मुहर लगाएं" en="Approve and seal" /></button>
              <button className="plain" disabled={busy} onClick={() => setAsking(true)}><T hi="सुधार मांगें" en="Ask for a correction" /></button>
            </>
          )}
        </div>
      </div>
    </article>
  );
}

export function Desk({ name, items }: { name: string; items: Passport[] }) {
  const router = useRouter();
  return (
    <>
      <div className="desk-head">
        <h1><T hi="मंज़ूरी बाकी है" en="Waiting for approval" /></h1>
        <p>{name} <button className="plain" onClick={async () => { await send("/api/session", { method: "DELETE" }); router.refresh(); }}><T hi="बाहर निकलें" en="Sign out" /></button></p>
      </div>
      {!items.length && <p className="empty"><T hi="सब देख लिया। नया सामान आते ही यहां दिखेगा।" en="All caught up. New pieces will appear here." /></p>}
      {items.map((p) => <Case key={`${p.code}${p.entries.length}`} p={p} onSettled={() => router.refresh()} />)}
    </>
  );
}
