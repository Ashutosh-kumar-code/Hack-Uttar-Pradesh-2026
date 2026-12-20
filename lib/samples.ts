import { publicKey, signingKey } from "./env.ts";
import { addEntry, sign } from "./seal.ts";
import type { Facts, Passport } from "./types.ts";
import { writeListing } from "./write.ts";

// Shown so a first-time visitor has something to open. Always labelled as samples.
const NOTES: (Facts & { code: string; transcript: string })[] = [
  { code: "NAMUNA-1", maker: "सुनीता देवी", craft: "banarasi-saree", district: "varanasi", material: "silk", technique: "kadhua", days: 12, price: 14500, materialCost: null,
    transcript: "मेरा नाम सुनीता देवी है। यह रेशम की बनारसी साड़ी है, कढ़ुआ बुनाई की। वाराणसी में बनी, बारह दिन लगे।" },
  { code: "NAMUNA-2", maker: "शबनम बानो", craft: "chikankari", district: "lucknow", material: "georgette", technique: "hand-embroidery", days: 9, price: 4800, materialCost: null,
    transcript: "मेरा नाम शबनम बानो है। जॉर्जेट पर चिकनकारी है, सारी कढ़ाई हाथ की। लखनऊ में नौ दिन लगे।" },
  { code: "NAMUNA-3", maker: "रामजतन प्रजापति", craft: "black-pottery", district: "azamgarh", material: "clay", technique: "wheel", days: 6, price: 1900, materialCost: null,
    transcript: "मेरा नाम रामजतन प्रजापति है। निज़ामाबाद की काली मिट्टी का बर्तन है, चाक पर बना। छह दिन लगे।" },
];

let cache: Passport[] | undefined;
export function samples(): Passport[] {
  return (cache ??= NOTES.map((n, i) => {
    const created = `2026-12-1${i + 2}T09:30:00.000Z`;
    const at = `2026-12-1${i + 4}T11:00:00.000Z`;
    const by = "नमूना समिति (Sample)";
    let entries = addEntry([], { type: "created", at: created, by: n.maker, note: "" });
    entries = addEntry(entries, { type: "verified", at, by, note: "" });
    const p: Passport = {
      ...n, ...writeListing(n), status: "verified", createdAt: created, photo: null, voice: null, entries,
      approval: { by, at, signature: "", publicKey: publicKey() }, scans: 0, sample: true,
    };
    p.approval!.signature = sign(p, signingKey());
    return p;
  }));
}
