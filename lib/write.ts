import { craftOf, materialOf, techniqueOf } from "./crafts.ts";
import { districtOf } from "./districts.ts";
import { fold, parseSpeech } from "./parse.ts";
import { roman } from "./roman.ts";
import type { Both, Draft, Facts } from "./types.ts";

/** Listing text built only from known facts. Hindi phrasing avoids gendered verbs. */
export function writeListing(f: Facts): { title: Both; story: Both } {
  const craft = craftOf(f.craft) ?? craftOf("other")!;
  const material = materialOf(f.material);
  const technique = techniqueOf(f.technique);
  const district = districtOf(f.district);
  const repeated = material && fold(craft.en).includes(fold(material.en));

  const title = {
    hi: material && !craft.hi.includes(material.hi) ? `${craft.hi}, ${material.hi}` : craft.hi,
    en: material && !repeated ? `${craft.en} in ${material.en.toLowerCase()}` : craft.en,
  };
  const hi: string[] = [];
  const en: string[] = [];
  if (f.maker) {
    hi.push(`यह काम ${f.maker} के हाथों का है।`);
    en.push(`This is the work of ${roman(f.maker)}.`);
  }
  if (district) {
    hi.push(`इसे ${district.hi}, उत्तर प्रदेश में बनाया गया।`);
    en.push(`It was made in ${district.en}, Uttar Pradesh.`);
  }
  if (material) {
    hi.push(`सामग्री: ${material.hi}।`);
    en.push(`Material: ${material.en.toLowerCase()}.`);
  }
  if (technique) {
    hi.push(`तरीका: ${technique.hi}।`);
    en.push(`Method: ${technique.en.toLowerCase()}.`);
  }
  if (f.days) {
    hi.push(`बनने में ${f.days} दिन लगे।`);
    en.push(`It took ${f.days} ${f.days === 1 ? "day" : "days"} to finish.`);
  }
  return { title, story: { hi: hi.join(" "), en: en.join(" ") } };
}

/** Words to listing, entirely on the device. */
export function draftFrom(transcript: string): Draft {
  const facts = parseSpeech(transcript);
  return { ...facts, ...writeListing(facts), transcript };
}
