import Link from "next/link";
import { Card } from "@/components/Card.tsx";
import { HomePlay } from "@/components/HomePlay.tsx";
import { Name, T } from "@/components/lang.tsx";
import { Weave } from "@/components/Weave.tsx";
import { samples } from "@/lib/samples.ts";
import { fingerprint } from "@/lib/seal.ts";
import { toPublic } from "@/lib/server.ts";
import { store } from "@/lib/store.ts";

export default async function Home() {
  const real = (await store().list("verified", 6)).map(toPublic);
  const shown = [...real, ...samples()].slice(0, 6);
  const hero = samples()[0];
  return (
    <>
      <section className="hero">
        <div className="hero-text">
          <h1><T hi="हर बुनाई के पीछे एक नाम है" en="Every weave has a name behind it" /></h1>
          <p><T
            hi="अपने काम के बारे में हिन्दी में बोलिए। लिस्टिंग बन जाएगी, समिति मुहर लगाएगी, और ग्राहक QR से जानेगा कि इसे किसने, कहां और कैसे बनाया।"
            en="Describe your work aloud in Hindi. It becomes a listing, your cooperative seals it, and a buyer scans the QR to see who made it, where and how." /></p>
          <div className="actions">
            <Link className="btn gold" href="/new"><T hi="बोलकर पासपोर्ट बनाएं" en="Make a passport" /></Link>
            <Link className="plain" href={`/p/${hero.code}`}><T hi="ग्राहक को क्या दिखता है" en="See what a buyer sees" /></Link>
          </div>
        </div>
        <Link href={`/p/${hero.code}`} className="hang">
          <span className="hang-tag">
            <Weave hash={fingerprint(hero)} craft={hero.craft} animate />
            <b><T {...hero.title} /></b>
            <span><Name name={hero.maker} />, <T hi="वाराणसी (नमूना)" en="Varanasi (sample)" /></span>
          </span>
        </Link>
      </section>

      <section className="spoken">
        <h2><T hi="बस इतना बोलना है" en="This is all it takes" /></h2>
        <p className="utterance" lang="hi">
          “मेरा नाम <mark data-hi="कारीगर" data-en="Maker">सुनीता देवी</mark> है। यह <mark data-hi="सामग्री" data-en="Material">रेशम</mark> की <mark data-hi="सामान" data-en="Craft">बनारसी साड़ी</mark> है, <mark data-hi="ज़िला" data-en="District">वाराणसी</mark> में <mark data-hi="तरीका" data-en="Method">हथकरघे</mark> पर बनी। <mark data-hi="दिन" data-en="Days">बारह दिन</mark> लगे।”
        </p>
        <p className="spoken-note"><T
          hi="जो कहा, वही लिखा जाता है। जो नहीं कहा, वह खाली रहता है। भेजने से पहले कारीगर सब कुछ बदल सकता है।"
          en="Only what was said gets written. What was not said stays blank, and the maker can change anything before sending it." /></p>
      </section>

      <HomePlay />

      <section className="shelf">
        <h2><T hi="मुहर लगे पासपोर्ट" en="Sealed passports" /></h2>
        <div className="cards">{shown.map((p) => <Card key={p.code} p={p} />)}</div>
      </section>
    </>
  );
}
