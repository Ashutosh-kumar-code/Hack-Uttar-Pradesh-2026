import Link from "next/link";
import { districtOf } from "@/lib/districts.ts";
import { fingerprint } from "@/lib/seal.ts";
import type { Passport } from "@/lib/types.ts";
import { T } from "./lang.tsx";
import { Weave } from "./Weave.tsx";

export function Card({ p }: { p: Passport }) {
  const d = districtOf(p.district);
  return (
    <Link href={`/p/${p.code}`} className="card">
      <div className="card-face">
        <Weave hash={fingerprint(p)} />
        {p.photo && <img src={p.photo.url} alt="" loading="lazy" />}
      </div>
      <h3><T {...p.title} /></h3>
      <p>{p.maker}{d && <>, <T hi={d.hi} en={d.en} /></>}</p>
      {p.sample && <p className="small"><T hi="नमूना" en="Sample record" /></p>}
    </Link>
  );
}
