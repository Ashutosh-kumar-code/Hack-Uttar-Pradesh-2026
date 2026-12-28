"use client";
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { CRAFTS, MATERIALS, TECHNIQUES } from "@/lib/crafts.ts";
import { listingAloud, scriptOf, spellCode } from "@/lib/aloud.ts";
import { DISTRICTS } from "@/lib/districts.ts";
import type { Draft, Passport } from "@/lib/types.ts";
import { draftFrom, writeListing } from "@/lib/write.ts";
import { T } from "./lang.tsx";
import { Later, send, tokenFor } from "./mine.ts";
import { CHANGED, deliver, discard, keep, pack, waiting } from "./outbox.ts";
import { Recorder } from "./Recorder.tsx";
import { Speak, SpeakBoth } from "./Speak.tsx";

const SAVED = "hunar.draft";
const EXAMPLE = "मेरा नाम सुनीता देवी है। यह रेशम की बनारसी साड़ी है, वाराणसी में हथकरघे पर बनी। बारह दिन लगे। धागे की लागत तीन हज़ार। कीमत आठ हज़ार रुपये।";
const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;

async function shrink(file: File): Promise<Blob> {
  const image = await createImageBitmap(file);
  const scale = Math.min(1, 1400 / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height);
  return new Promise((ok, no) => canvas.toBlob((b) => (b ? ok(b) : no(new Error())), "image/jpeg", 0.82));
}

const Field = ({ hi, en, children, wide }: { hi: string; en: string; children: ReactNode; wide?: boolean }) => (
  <label className={`field ${wide ? "wide" : ""}`}><span><T hi={hi} en={en} /></span>{children}</label>
);

const Choice = ({ list, value, onPick, required }: { list: { key: string; hi: string; en: string }[]; value: string; onPick: (key: string) => void; required?: boolean }) => (
  <select required={required} value={value} onChange={(e) => onPick(e.target.value)}>
    <option value="" />
    {list.map((c) => <option key={c.key} value={c.key}>{c.hi} / {c.en}</option>)}
  </select>
);

const Amount = ({ value, max, onPick }: { value: number | null; max: number; onPick: (n: number | null) => void }) => (
  <input type="number" min={0} max={max} value={value ?? ""} onChange={(e) => onPick(e.target.value === "" ? null : Math.max(0, Math.round(Number(e.target.value))))} />
);

export function Maker({ serverSpeech, edit }: { serverSpeech: boolean; edit?: string }) {
  const [step, setStep] = useState<"photo" | "voice" | "review" | "done" | "loading">(edit ? "loading" : "photo");
  const [photo, setPhoto] = useState<Blob | null>(null);
  const [photoUrl, setPhotoUrl] = useState("");
  const [voice, setVoice] = useState<Blob | null>(null);
  const [typed, setTyped] = useState("");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [touched, setTouched] = useState(false); // listing text edited by hand
  const [note, setNote] = useState("");
  const [wage, setWage] = useState(600);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [code, setCode] = useState("");
  const [held, setHeld] = useState(false); // saved on the phone, not sent yet

  useEffect(() => {
    if (edit) {
      send<Passport>(`/api/passports/${edit}`, { headers: { "x-owner-token": tokenFor(edit) } })
        .then((p) => {
          setDraft(p);
          setPhotoUrl(p.photo?.url ?? "");
          const { title, story } = writeListing(p);
          setTouched(JSON.stringify([title, story]) !== JSON.stringify([p.title, p.story]));
          setNote(p.status === "returned" ? (p.entries.at(-1)?.note ?? "") : "");
          setStep("review");
        })
        .catch((e) => setError(e.message));
      return;
    }
    // A dropped call or a reload should not cost the maker their words.
    setTyped(sessionStorage.getItem(SAVED) ?? "");
  }, [edit]);
  useEffect(() => {
    if (typed && !edit && step !== "done") sessionStorage.setItem(SAVED, typed);
  }, [typed, edit, step]);

  useEffect(() => {
    if (!held) return;
    const look = () => void waiting().then((all) => setHeld(all.some((w) => w.code === code)));
    look();
    addEventListener(CHANGED, look);
    return () => removeEventListener(CHANGED, look);
  }, [held, code]);

  async function attempt(work: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await work();
    } catch (e) {
      setError((e as Error).message);
      scrollTo({ top: 0 });
    } finally {
      setBusy(false);
    }
  }

  const choosePhoto = (file?: File) => file && attempt(async () => {
    const small = await shrink(file).catch(() => {
      throw new Error("यह फोटो नहीं खुली, दूसरी चुनें / That photo would not open, try another");
    });
    setPhoto(small);
    setPhotoUrl(URL.createObjectURL(small));
  });

  const understand = (text: string, clip: Blob | null) => attempt(async () => {
    if (!text && !clip) throw new Error("कुछ सुनाई नहीं दिया। दोबारा बोलें या नीचे लिखें / Nothing was heard. Speak again or type below");
    let result: Draft;
    if (text) result = draftFrom(text);
    else {
      const form = new FormData();
      form.set("audio", clip!);
      result = await send<Draft>("/api/listen", { method: "POST", body: form });
    }
    setDraft(result);
    setTyped(result.transcript);
    setTouched(false);
    setStep("review");
    scrollTo({ top: 0 });
  });

  // Until the maker rewrites the listing, it follows the facts.
  const set = (change: Partial<Draft>) => setDraft((d) => {
    const next = { ...d!, ...change };
    return touched ? next : { ...next, ...writeListing(next) };
  });
  const rewrite = (change: Partial<Draft>) => {
    setTouched(true);
    setDraft((d) => ({ ...d!, ...change }));
  };

  const save = () => attempt(async () => {
    const { maker, craft, district, material, technique, days, price, materialCost, title, story, transcript } = draft!;
    const clean: Draft = { maker, craft, district, material, technique, days, price, materialCost, title, story, transcript };
    if (edit) {
      const form = new FormData();
      form.set("draft", JSON.stringify(clean));
      if (photo) form.set("photo", photo);
      if (voice) form.set("voice", voice);
      await send(`/api/passports/${edit}`, { method: "PUT", body: form, headers: { "x-owner-token": tokenFor(edit) } });
      setCode(edit);
    } else {
      const parcel = pack(clean, photo, voice);
      // Saved first, so closing the tab halfway loses nothing. Some private modes refuse storage.
      const stored = keep(parcel).then(() => true, () => false);
      const clear = () => stored.then((yes) => (yes ? discard(parcel.token) : undefined)).catch(() => {});
      // Slow phone storage must not hold up sending. A leftover copy is harmless: resending makes no duplicate.
      await Promise.race([stored, new Promise((done) => setTimeout(done, 1500))]);
      try {
        await deliver(parcel);
        void clear();
      } catch (e) {
        if (!(e instanceof Later)) {
          void clear();
          throw e;
        }
        if (!(await stored)) throw e;
        setHeld(true);
      }
      setCode(parcel.code);
      sessionStorage.removeItem(SAVED);
    }
    setStep("done");
    scrollTo({ top: 0 });
  });

  const another = () => {
    setPhoto(null);
    setPhotoUrl("");
    setVoice(null);
    setTyped("");
    setDraft(null);
    setTouched(false);
    setHeld(false);
    setStep("photo");
  };

  const perDay = draft?.price && draft.days ? Math.round((draft.price - (draft.materialCost ?? 0)) / draft.days) : null;
  const fair = draft?.days ? draft.days * wage + (draft.materialCost ?? 0) : null;
  const photoPicker = (
    <label className={`photo-drop ${photoUrl ? "has" : ""}`}>
      {photoUrl ? <img src={photoUrl} alt="" /> : null}
      <span>{photoUrl ? <T hi="फोटो बदलें" en="Change photo" /> : <T hi="फोटो खींचें या चुनें" en="Take or choose a photo" />}</span>
      <input type="file" accept="image/*" onChange={(e) => choosePhoto(e.target.files?.[0])} />
    </label>
  );

  return (
    <div className="maker">
      {error && <p className="error" role="alert">{error}</p>}

      {step === "loading" && !error && <p><T hi="खुल रहा है…" en="Opening…" /></p>}

      {step === "photo" && (
        <section className="step">
          <h1><T hi="पहले अपने सामान की फोटो" en="First, a photo of your work" /></h1>
          <p><T hi="दिन की रोशनी में, पूरा सामान दिखे तो सबसे अच्छा।" en="Daylight is best, with the whole piece in view." /></p>
          {photoPicker}
          <div className="actions">
            <button type="button" className="btn" disabled={busy} onClick={() => setStep("voice")}>
              {photoUrl ? <T hi="आगे, अब बोलें" en="Next, tell us about it" /> : <T hi="फोटो बाद में लगाएंगे" en="Add the photo later" />}
            </button>
          </div>
        </section>
      )}

      {step === "voice" && (
        <section className="step">
          <h1><T hi="अब इसके बारे में बताइए" en="Now tell us about it" /></h1>
          <p><T hi="अपना नाम, क्या बनाया, किस चीज़ से, कहां, कितने दिन में और कीमत।" en="Your name, what it is, the material, where, how many days, and the price." /></p>
          <Recorder serverSpeech={serverSpeech} onDone={(clip, text) => {
            setVoice(clip);
            if (text) setTyped(text);
            void understand(serverSpeech ? "" : text, serverSpeech ? clip : null);
          }} />
          <Field hi="या यहां लिख दें" en="Or type it here" wide>
            <textarea rows={4} value={typed} onChange={(e) => setTyped(e.target.value)} placeholder={EXAMPLE} maxLength={3000} />
          </Field>
          <div className="actions">
            <button type="button" className="btn" disabled={busy || !typed.trim()} onClick={() => understand(typed.trim(), null)}>
              {busy ? <T hi="समझ रहे हैं…" en="Working it out…" /> : <T hi="लिस्टिंग बनाएं" en="Make the listing" />}
            </button>
            <button type="button" className="plain" onClick={() => setTyped(EXAMPLE)}><T hi="उदाहरण भर दें" en="Fill in an example" /></button>
            <button type="button" className="plain" onClick={() => setStep("photo")}><T hi="पीछे" en="Back" /></button>
          </div>
        </section>
      )}

      {step === "review" && draft && (
        <form className="step" onSubmit={(e) => { e.preventDefault(); void save(); }}>
          <h1><T hi="एक बार देख लें" en="Check what we heard" /></h1>
          {note && <div className="note"><p><T hi="समिति ने लिखा:" en="The reviewer wrote:" /> {note}</p><div className="listen-row"><Speak text={note} lang={scriptOf(note)} /></div></div>}
          <p><T hi="जो खाली है वह सुनाई नहीं दिया। भर दें या छोड़ दें।" en="Anything blank was not mentioned. Fill it in, or leave it." /></p>
          <div className="listen-row"><SpeakBoth text={listingAloud(draft)} label={{ hi: "सुनें, ग्राहक क्या पढ़ेगा", en: "Hear what buyers will read" }} /></div>
          <div className="review">
            <div>{photoPicker}</div>
            <div className="fields">
              <Field hi="कारीगर का नाम" en="Maker's name"><input required minLength={2} maxLength={60} value={draft.maker} onChange={(e) => set({ maker: e.target.value })} /></Field>
              <Field hi="क्या बनाया" en="What it is"><Choice required list={CRAFTS} value={draft.craft} onPick={(craft) => set({ craft })} /></Field>
              <Field hi="ज़िला" en="District"><Choice required list={DISTRICTS} value={draft.district} onPick={(district) => set({ district })} /></Field>
              <Field hi="सामग्री" en="Material"><Choice list={MATERIALS} value={draft.material} onPick={(material) => set({ material })} /></Field>
              <Field hi="तरीका" en="Method"><Choice list={TECHNIQUES} value={draft.technique} onPick={(technique) => set({ technique })} /></Field>
              <Field hi="कितने दिन लगे" en="Days of work"><Amount value={draft.days} max={2000} onPick={(days) => set({ days })} /></Field>
              <Field hi="कीमत (₹)" en="Price (₹)"><Amount value={draft.price} max={10000000} onPick={(price) => set({ price })} /></Field>
              <Field hi="लागत (₹), ग्राहक को नहीं दिखेगी" en="Material cost (₹), hidden from buyers"><Amount value={draft.materialCost} max={10000000} onPick={(materialCost) => set({ materialCost })} /></Field>

              {fair !== null && (
                <div className="wage wide">
                  <p>{perDay !== null
                    ? <T hi={`इस कीमत पर आपकी एक दिन की कमाई ${rupees(perDay)}`} en={`At this price you earn ${rupees(perDay)} a day`} />
                    : <T hi="कीमत सोच रहे हैं?" en="Deciding on a price?" />}</p>
                  <label>
                    <T hi={`एक दिन के ${rupees(wage)} चाहिए, तो कीमत ${rupees(fair)}`} en={`To earn ${rupees(wage)} a day, charge ${rupees(fair)}`} />
                    <input type="range" min={300} max={2000} step={50} value={wage} onChange={(e) => setWage(Number(e.target.value))} />
                  </label>
                  <button type="button" className="plain" onClick={() => set({ price: fair })}><T hi="यही कीमत रखें" en="Use this price" /></button>
                </div>
              )}

              <Field hi="शीर्षक, हिन्दी" en="Title, Hindi"><input lang="hi" required minLength={2} maxLength={120} value={draft.title.hi} onChange={(e) => rewrite({ title: { ...draft.title, hi: e.target.value } })} /></Field>
              <Field hi="शीर्षक, अंग्रेज़ी" en="Title, English"><input lang="en" required minLength={2} maxLength={120} value={draft.title.en} onChange={(e) => rewrite({ title: { ...draft.title, en: e.target.value } })} /></Field>
              <Field hi="कहानी, हिन्दी" en="Story, Hindi" wide><textarea lang="hi" rows={4} maxLength={1200} value={draft.story.hi} onChange={(e) => rewrite({ story: { ...draft.story, hi: e.target.value } })} /></Field>
              <Field hi="कहानी, अंग्रेज़ी" en="Story, English" wide><textarea lang="en" rows={4} maxLength={1200} value={draft.story.en} onChange={(e) => rewrite({ story: { ...draft.story, en: e.target.value } })} /></Field>
            </div>
          </div>
          <p className="small"><T hi="मंज़ूरी के बाद आपका नाम, फोटो, आवाज़ और ऊपर लिखी बातें QR खोलने वाले हर व्यक्ति को दिखेंगी।" en="Once approved, your name, photo, voice and the details above are visible to anyone who opens the QR." /></p>
          <div className="actions">
            <button className="btn" disabled={busy}>{busy ? <T hi="भेज रहे हैं…" en="Sending…" /> : <T hi="समिति को भेजें" en="Send for approval" />}</button>
            {!edit && <button type="button" className="plain" onClick={() => setStep("voice")}><T hi="दोबारा बोलें" en="Speak again" /></button>}
          </div>
        </form>
      )}

      {step === "done" && (
        <section className="step">
          <h1 aria-live="polite">{held
            ? <T hi="आपके फोन में रख लिया" en="Saved on your phone" />
            : <T hi="समिति के पास पहुंच गया" en="Sent to the cooperative" />}</h1>
          {held && <p className="note"><T hi="अभी भेज नहीं पाए। नेटवर्क आते ही अपने आप चला जाएगा। पेज बंद हो जाए, तो नेटवर्क में यह साइट एक बार खोल लें।" en="It could not be sent yet. It will go by itself when the network returns. If you close this page, open the site once when you are back online." /></p>}
          <p><T hi="मंज़ूरी मिलते ही QR टैग छप सकेगा। इसका नंबर:" en="The QR tag can be printed once they approve. Its number:" /> <b className="code">{code}</b></p>
          <div className="listen-row"><SpeakBoth text={{ hi: `टैग का नंबर: ${spellCode(code)}`, en: `Tag number: ${spellCode(code)}` }} label={{ hi: "नंबर सुनें", en: "Hear the number" }} /></div>
          <div className="actions">
            {!held && <Link className="btn" href="/mine"><T hi="मेरा सामान देखें" en="See my work" /></Link>}
            {!edit && <button type="button" className="plain" onClick={another}><T hi="एक और जोड़ें" en="Add another" /></button>}
          </div>
        </section>
      )}
    </div>
  );
}
