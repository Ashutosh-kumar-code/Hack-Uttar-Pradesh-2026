import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { PrintButton } from "@/components/SealCheck.tsx";
import { T } from "@/components/lang.tsx";
import { Weave } from "@/components/Weave.tsx";
import { districtOf } from "@/lib/districts.ts";
import { roman } from "@/lib/roman.ts";
import { fingerprint } from "@/lib/seal.ts";
import { findPassport, siteUrl } from "@/lib/server.ts";

export const metadata = { title: "QR tag", robots: { index: false } };

export default async function Page({ params }: { params: Promise<{ code: string }> }) {
  const p = await findPassport((await params).code);
  if (p?.status !== "verified") notFound();
  const qr = await QRCode.toString(`${await siteUrl()}/p/${p.code}`, { type: "svg", margin: 0, errorCorrectionLevel: "M", color: { dark: "#10231d", light: "#ffffff" } });
  const d = districtOf(p.district);
  return (
    <div className="page tag-page">
      <div className="tag">
        <Weave hash={fingerprint(p)} craft={p.craft} />
        <div className="tag-body">
          <h1><span lang="hi">{p.title.hi}</span><small lang="en">{p.title.en}</small></h1>
          <p className="tag-maker"><span lang="hi">{p.maker}{d && `, ${d.hi}`}</span><small lang="en">{roman(p.maker)}{d && `, ${d.en}`}</small></p>
          <div className="qr" role="img" aria-label={`QR ${p.code}`} dangerouslySetInnerHTML={{ __html: qr }} />
          <p className="tag-help"><span lang="hi">स्कैन करें। बूटा मिलाएं।</span> <span lang="en">Scan, then match the motif.</span></p>
          <p className="code">{p.code}</p>
        </div>
      </div>
      <div className="no-print"><PrintButton /><p className="small"><T hi="मोटे कागज़ पर छापें और धागे से बांधें।" en="Print on card and tie it on with thread." /></p></div>
    </div>
  );
}
