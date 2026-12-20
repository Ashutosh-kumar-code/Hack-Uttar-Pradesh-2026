import { craftOf, materialOf } from "./crafts.ts";
import { districtOf } from "./districts.ts";
import { parseSpeech } from "./parse.ts";
import type { Both, Facts, Media } from "./types.ts";

export type Check = { ok: boolean; text: Both };

/** Questions a reviewer should settle before signing. */
export function runChecks(p: Facts & { photo: Media | null; voice: Media | null; transcript: string }): Check[] {
  const craft = craftOf(p.craft);
  const district = districtOf(p.district);
  const checks: Check[] = [];

  if (craft?.home && district) {
    const ok = craft.home.includes(district.key);
    checks.push({ ok, text: ok
      ? { hi: `${craft.hi} का काम ${district.hi} में होता आया है`, en: `${craft.en} is an established craft in ${district.en}` }
      : { hi: `${district.hi} में ${craft.hi} का काम आम तौर पर नहीं होता। कारीगर से पूछें`, en: `${craft.en} is not usually made in ${district.en}. Ask the maker` } });
  }
  if (craft?.minDays && p.days) {
    const ok = p.days >= craft.minDays;
    checks.push({ ok, text: ok
      ? { hi: `${p.days} दिन इस काम के लिए ठीक लगते हैं`, en: `${p.days} days is plausible for this work` }
      : { hi: `${p.days} दिन कम लगते हैं। मशीन का काम तो नहीं?`, en: `${p.days} days looks short. Could it be machine-made?` } });
  }
  // The form can be edited after speaking, so compare it with what was said.
  const said = parseSpeech(p.transcript);
  const differs = (was: Both | undefined, now: Both | undefined) => {
    if (was && was.hi !== now?.hi)
      checks.push({ ok: false, text: { hi: `बोला था "${was.hi}", लिखा है "${now?.hi ?? "खाली"}"`, en: `Said "${was.en}", but the form says "${now?.en ?? "nothing"}"` } });
  };
  const days = (n: number | null) => (n ? { hi: `${n} दिन`, en: `${n} days` } : undefined);
  differs(districtOf(said.district), district);
  differs(materialOf(said.material), materialOf(p.material));
  differs(days(said.days), days(p.days));

  checks.push(p.photo
    ? { ok: true, text: { hi: "सामान की फोटो लगी है", en: "Product photo attached" } }
    : { ok: false, text: { hi: "फोटो नहीं है", en: "No product photo" } });
  checks.push(p.voice || p.transcript
    ? { ok: true, text: { hi: "कारीगर का बयान दर्ज है", en: "The maker's own account is on record" } }
    : { ok: false, text: { hi: "कारीगर का बयान नहीं है", en: "No account from the maker" } });
  return checks;
}
