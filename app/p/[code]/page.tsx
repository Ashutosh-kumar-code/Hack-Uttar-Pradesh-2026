import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { SealCheck, Share } from "@/components/SealCheck.tsx";
import { SpeakBoth } from "@/components/Speak.tsx";
import { Name, T } from "@/components/lang.tsx";
import { Weave } from "@/components/Weave.tsx";
import { listingAloud } from "@/lib/aloud.ts";
import { materialOf, techniqueOf } from "@/lib/crafts.ts";
import { districtOf } from "@/lib/districts.ts";
import { publicKey } from "@/lib/env.ts";
import { fingerprint } from "@/lib/seal.ts";
import { findPassport, siteUrl } from "@/lib/server.ts";

type Props = { params: Promise<{ code: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await findPassport((await params).code);
  if (p?.status !== "verified") return { title: "Passport", robots: { index: false } };
  return {
    title: p.title.en,
    description: p.story.en,
    openGraph: { title: `${p.title.hi} / ${p.title.en}`, description: p.story.hi, images: p.photo ? [new URL(p.photo.url, await siteUrl()).href] : [] },
  };
}

const EVENTS = {
  created: { hi: "कारीगर ने दर्ज किया", en: "Recorded by the maker" },
  edited: { hi: "कारीगर ने सुधारा", en: "Corrected by the maker" },
  returned: { hi: "समिति ने सुधार मांगा", en: "Correction requested" },
  verified: { hi: "समिति ने मुहर लगाई", en: "Sealed by the cooperative" },
};
const day = (iso: string, locale: string) => new Date(iso).toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" });
const When = ({ iso }: { iso: string }) => <T hi={day(iso, "hi-IN")} en={day(iso, "en-IN")} />;
const Row = ({ hi, en, children }: { hi: string; en: string; children: ReactNode }) => <div><dt><T hi={hi} en={en} /></dt><dd>{children}</dd></div>;

export default async function Page({ params }: Props) {
  const p = await findPassport((await params).code);
  if (!p) notFound();
  if (p.status !== "verified")
    return (
      <div className="page empty">
        <h1><T hi="अभी मुहर नहीं लगी" en="Not sealed yet" /></h1>
        <p><T hi="समिति की मंज़ूरी के बाद यह पासपोर्ट यहां खुलेगा।" en="This passport opens here once the cooperative approves it." /></p>
      </div>
    );

  const print = fingerprint(p);
  const [material, technique, district] = [materialOf(p.material), techniqueOf(p.technique), districtOf(p.district)];
  return (
    <div className="page passport">
      {p.sample && <p className="note"><T hi="यह नमूना है। इसमें दिए नाम असली कारीगरों के नहीं हैं।" en="This is a sample. The people named in it are not real." /></p>}
      <article className="booklet">
        <div className="booklet-photo">{p.photo ? <img src={p.photo.url} alt={p.title.en} /> : <Weave hash={print} craft={p.craft} animate />}</div>
        <div className="booklet-data">
          <h1><T {...p.title} /></h1>
          <dl>
            <Row hi="कारीगर" en="Maker"><Name name={p.maker} /></Row>
            {district && <Row hi="ज़िला" en="District"><T hi={district.hi} en={district.en} /></Row>}
            {material && <Row hi="सामग्री" en="Material"><T hi={material.hi} en={material.en} /></Row>}
            {technique && <Row hi="तरीका" en="Method"><T hi={technique.hi} en={technique.en} /></Row>}
            {p.days ? <Row hi="मेहनत" en="Work"><T hi={`${p.days} दिन`} en={`${p.days} days`} /></Row> : null}
            {p.price ? <Row hi="कीमत" en="Price">₹{p.price.toLocaleString("en-IN")}</Row> : null}
            <Row hi="मुहर" en="Sealed by"><Name name={p.approval!.by} /></Row>
            <Row hi="तारीख" en="Date"><When iso={p.approval!.at} /></Row>
          </dl>
        </div>
        <div className="ident">
          <p><span><T hi="टैग नंबर" en="Tag number" /></span><b>{p.code}</b></p>
          <p><span><T hi="रिकॉर्ड की पहचान" en="Record fingerprint" /></span><b>{print.slice(0, 16).toUpperCase().match(/.{4}/g)!.join(" ")}</b></p>
          <p className="small"><T hi="जानकारी में एक अक्षर भी बदले, तो यह पहचान और ऊपर का बूटा, दोनों बदल जाते हैं।" en="Change even one letter of the record and this fingerprint and the motif above both change." /></p>
        </div>
      </article>

      <section className="story">
        <div>
          <h2><T hi="कारीगर की बात" en="In the maker's words" /></h2>
          {p.transcript && <blockquote lang="hi">{p.transcript}</blockquote>}
          {p.voice && <audio controls preload="none" src={p.voice.url} />}
        </div>
        <div>
          <p><T {...p.story} /></p>
          <div className="listen-row"><SpeakBoth text={listingAloud(p)} /></div>
        </div>
      </section>

      <SealCheck p={p} publicKey={publicKey()} />

      <section className="journey">
        <h2><T hi="अब तक का सफ़र" en="Its journey so far" /></h2>
        <ol>
          {p.entries.map((e) => <li key={e.hash}><b><T {...EVENTS[e.type]} /></b><span><Name name={e.by} />, <When iso={e.at} /></span></li>)}
        </ol>
        {!p.sample && p.scans > 0 && <p><T hi={`अब तक ${p.scans} बार देखा गया। आपका टैग नया है और गिनती बहुत ज़्यादा है, तो विक्रेता से पूछें।`} en={`Opened ${p.scans} times so far. If your tag is new and this number is high, ask the seller about it.`} /></p>}
      </section>

      <Share url={`${await siteUrl()}/p/${p.code}`} title={p.title} />
      <p><Link className="plain" href={`/p/${p.code}/tag`}><T hi="QR टैग देखें" en="See the QR tag" /></Link></p>
    </div>
  );
}
