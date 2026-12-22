import type { Both } from "./types.ts";

type Listing = { title: Both; story: Both; price: number | null };

/** What the buyer will read, as one passage to be spoken. */
export function listingAloud({ title, story, price }: Listing): Both {
  const hi = [`${title.hi.trim()}।`, story.hi.trim()];
  const en = [`${title.en.trim()}.`, story.en.trim()];
  if (price) {
    hi.push(`कीमत ${price} रुपये।`);
    en.push(`Price: ${price} rupees.`);
  }
  return { hi: hi.filter(Boolean).join(" "), en: en.filter(Boolean).join(" ") };
}

/** A tag number read one character at a time, so it can be written down. */
export const spellCode = (code: string) => code.split("").join(", ");

/** Hindi if the text has any Devanagari in it. */
export const scriptOf = (text: string): "hi" | "en" => (/[\u0900-\u097F]/.test(text) ? "hi" : "en");
