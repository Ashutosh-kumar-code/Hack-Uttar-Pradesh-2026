import { CRAFTS, MATERIALS, TECHNIQUES, type Term } from "./crafts.ts";
import { DISTRICTS } from "./districts.ts";
import type { Facts } from "./types.ts";

const DEVANAGARI_ZERO = 0x0966;

/** Fold spelling differences that speech engines are inconsistent about. */
export function fold(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f\u093c]/g, "") // latin accents, nukta
    .replace(/\u0901/g, "\u0902") // chandrabindu to anusvara
    .replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - DEVANAGARI_ZERO))
    .replace(/(\d),(?=\d)/g, "$1")
    .toLowerCase();
}

const split = (text: string) => text.split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean);

const NUMBERS: Record<string, number> = {};
const addNumbers = (start: number, words: string) =>
  words.split(" ").forEach((group, i) => group.split("/").forEach((w) => (NUMBERS[fold(w)] = start + i)));
addNumbers(1, "एक/ek/one दो/do/two तीन/teen/three चार/char/chaar/four पांच/paanch/panch/five छह/छः/छे/chhah/chhe/che/six सात/saat/sat/seven आठ/aath/ath/eight नौ/nau/nine दस/das/ten ग्यारह/gyarah/eleven बारह/barah/baarah/twelve तेरह/terah/thirteen चौदह/chaudah/fourteen पंद्रह/पन्द्रह/pandrah/fifteen सोलह/solah/sixteen सत्रह/satrah अठारह/atharah उन्नीस/unnis बीस/bees/bis/twenty");
addNumbers(21, "इक्कीस/ikkis बाईस/bais तेईस/teis चौबीस/chaubis पच्चीस/pachchis/pachis छब्बीस/chhabbis सत्ताईस/sattais अट्ठाईस/atthais उनतीस/untis तीस/tees/tis/thirty");
Object.entries({ 35: "पैंतीस/paintis", 40: "चालीस/chalis/chaalis/forty", 45: "पैंतालीस/paintalis", 50: "पचास/pachas/pachaas/fifty", 60: "साठ/saath/sixty", 70: "सत्तर/sattar", 75: "पचहत्तर/pachhattar", 80: "अस्सी/assi", 90: "नब्बे/nabbe" })
  .forEach(([n, words]) => addNumbers(Number(n), words));
const SCALES: Record<string, number> = { "सौ": 100, sau: 100, hundred: 100, "हजार": 1000, hazaar: 1000, hazar: 1000, hajar: 1000, thousand: 1000, "लाख": 100000, lakh: 100000 };
const isNumber = (t: string) => /^\d+$/.test(t) || t in NUMBERS || t in SCALES;

/** "आठ हज़ार पांच सौ" is 8500, while "8-10" keeps the later figure. */
export function readNumber(tokens: string[]): number {
  let total = 0;
  let current = 0;
  for (const t of tokens) {
    const scale = SCALES[t];
    if (scale === 100) current = (current || 1) * 100;
    else if (scale) {
      total += (current || 1) * scale;
      current = 0;
    } else {
      const n = /^\d+$/.test(t) ? Number(t) : NUMBERS[t];
      current = current >= 100 && current % 100 === 0 && n < 100 ? current + n : n;
    }
  }
  return total + current;
}

const DAY_UNITS: Record<string, number> = {};
const unit = (n: number, words: string) => words.split(" ").forEach((w) => (DAY_UNITS[fold(w)] = n));
unit(1, "दिन दिनों din dino day days");
unit(7, "हफ्ता हफ्ते हफ्तों सप्ताह hafta hafte week weeks");
unit(30, "महीना महीने महीनों माह mahina mahine month months");
const RUPEES = new Set(["रुपये", "रुपए", "रुपया", "रूपये", "रुपयों", "rupaye", "rupay", "rupees", "rupee", "rs"].map(fold));
const COST_WORDS = new Set(["लागत", "धागा", "धागे", "सामान", "कच्चा", "lagat", "dhaga", "dhage", "cost"].map(fold));

const PRICE_WORDS = new Set(["कीमत", "दाम", "मूल्य", "kimat", "keemat", "qeemat", "daam", "dam", "price"].map(fold));

/** The nearest of "लागत" or "कीमत" in the three words before an amount, so "लागत 2000 कीमत 6000" splits right. */
function moneyWordBefore(tokens: string[], i: number): "cost" | "price" | null {
  for (let j = i - 1; j >= Math.max(0, i - 3); j--) {
    if (COST_WORDS.has(tokens[j])) return "cost";
    if (PRICE_WORDS.has(tokens[j])) return "price";
  }
  return null;
}

function quantities(tokens: string[]) {
  let days: number | null = null;
  let price: number | null = null;
  let materialCost: number | null = null;
  for (let i = 0; i < tokens.length; i++) {
    if (!isNumber(tokens[i])) continue;
    let end = i;
    while (end < tokens.length && isNumber(tokens[end])) end++;
    const value = readNumber(tokens.slice(i, end));
    const next = tokens[end] ?? "";
    if (DAY_UNITS[next]) days ??= value * DAY_UNITS[next];
    else {
      const word = moneyWordBefore(tokens, i);
      // "लागत तीन हज़ार" is money even without "रुपये"; "धागा दो किलो" is not.
      if (!RUPEES.has(next) && (!word || value < 10)) {
        i = end;
        continue;
      }
      if (word === "cost") materialCost ??= value;
      else price ??= value;
    }
    i = end;
  }
  return { days, price, materialCost };
}

/** Longest phrase wins, so "बनारसी साड़ी" beats plain "साड़ी". */
function match(list: Pick<Term, "key" | "words">[], haystack: string): string {
  let best = { key: "", length: 0 };
  for (const { key, words } of list)
    for (const word of words) {
      const needle = ` ${split(fold(word)).join(" ")} `;
      if (needle.length > best.length && haystack.includes(needle)) best = { key, length: needle.length };
    }
  return best.key;
}

const NAME_STOP = new Set(["है", "हैं", "और", "मैं", "में", "यह", "ये", "से", "hai", "hain", "aur", "main", "mai", "yeh", "ye", "se", "and", "i", "from", "this"].map(fold));

function makerName(raw: string[], tokens: string[]): string {
  for (let i = 1; i < tokens.length; i++) {
    const hindi = ["नाम", "naam", "nam"].includes(tokens[i]) && ["मेरा", "mera", "हमारा", "hamara"].includes(tokens[i - 1]);
    const english = tokens[i] === "is" && tokens[i - 1] === "name";
    if (!hindi && !english) continue;
    const name: string[] = [];
    for (let j = i + 1; j < tokens.length && name.length < 3 && !NAME_STOP.has(tokens[j]); j++)
      name.push(raw[j].replace(/^[a-z]/, (c) => c.toUpperCase()));
    return name.join(" ");
  }
  return "";
}

/** Works without a network or any key. Says nothing about what it did not hear. */
export function parseSpeech(text: string): Facts {
  const clean = text.normalize("NFC").replace(/₹\s*([\d,०-९]+)/g, "$1 रुपये").replace(/([\d०-९]),(?=[\d०-९])/g, "$1");
  const raw = split(clean);
  const tokens = raw.map(fold);
  const haystack = ` ${tokens.join(" ")} `;
  return {
    maker: makerName(raw, tokens),
    craft: match(CRAFTS, haystack),
    district: match(DISTRICTS, haystack),
    material: match(MATERIALS, haystack),
    technique: match(TECHNIQUES, haystack),
    ...quantities(tokens),
  };
}
