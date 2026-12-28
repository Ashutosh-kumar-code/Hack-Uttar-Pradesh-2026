// Names in Devanagari, written in Latin letters for the English page: "शबनम बानो" → "Shabnam Bano".
// Rule-based, so a rare name can come out imperfect; the maker can still edit the English story.

const CONSONANTS: Record<string, string> = {
  क: "k", ख: "kh", ग: "g", घ: "gh", ङ: "n", च: "ch", छ: "chh", ज: "j", झ: "jh", ञ: "n",
  ट: "t", ठ: "th", ड: "d", ढ: "dh", ण: "n", त: "t", थ: "th", द: "d", ध: "dh", न: "n",
  प: "p", फ: "ph", ब: "b", भ: "bh", म: "m", य: "y", र: "r", ल: "l", व: "v",
  श: "sh", ष: "sh", स: "s", ह: "h",
};
// With a nukta (़): क़ ख़ ग़ ज़ ड़ ढ़ फ़ य़
const NUKTA: Record<string, string> = { क: "q", ख: "kh", ग: "g", ज: "z", ड: "r", ढ: "rh", फ: "f", य: "y" };
const VOWELS: Record<string, string> = { अ: "a", आ: "a", इ: "i", ई: "i", उ: "u", ऊ: "u", ऋ: "ri", ए: "e", ऐ: "ai", ओ: "o", औ: "au" };
const SIGNS: Record<string, string> = { "ा": "a", "ि": "i", "ी": "i", "ु": "u", "ू": "u", "ृ": "ri", "े": "e", "ै": "ai", "ो": "o", "ौ": "au" };
const VIRAMA = "्";
const NASAL = /[ंँ]/;

// A consonant with its vowel: "a" is the unwritten one, "" means none (virama, or dropped).
type Unit = { c: string; v: string; long?: boolean; nasal?: boolean; implicit?: boolean };

function units(word: string): Unit[] {
  const out: Unit[] = [];
  const chars = [...word.normalize("NFC").replace(/[क-य]़/g, (m) => m.normalize("NFD"))];
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (CONSONANTS[ch]) {
      const nukta = chars[i + 1] === "़";
      if (nukta) i++;
      out.push({ c: nukta ? (NUKTA[ch] ?? CONSONANTS[ch]) : CONSONANTS[ch], v: "a", implicit: true });
    } else if (SIGNS[ch] !== undefined && out.length) {
      Object.assign(out.at(-1)!, { v: SIGNS[ch], implicit: false, long: ch === "ी" });
    } else if (ch === VIRAMA && out.length) {
      Object.assign(out.at(-1)!, { v: "", implicit: false });
    } else if (VOWELS[ch]) {
      out.push({ c: "", v: VOWELS[ch], long: ch === "ई" });
    } else if (NASAL.test(ch) && out.length) {
      out.at(-1)!.nasal = true;
    } else if (ch === "ः" && out.length) {
      out.at(-1)!.v += "h";
    }
  }
  return out;
}

/** Hindi does not say every written "a": राम is "Ram", शबनम is "Shabnam". */
function dropSilentA(u: Unit[]) {
  const last = u.length - 1;
  if (last > 0 && u[last].implicit && u[last].c) u[last].v = "";
  for (let i = 1; i < last - 1; i++) {
    const [prev, next] = [u[i - 1], u[i + 1]];
    if (u[i].implicit && u[i].c && prev.v && next.c && next.v) u[i].v = "";
  }
}

function romanWord(word: string): string {
  const u = units(word);
  dropSilentA(u);
  let s = "";
  u.forEach((x, i) => {
    // ई in the first syllable reads "ee", as in Meena or Deepak; later it is "i", as in Sunita.
    const v = x.long && i === 0 ? "ee" : x.v;
    s += x.c + v;
    if (x.nasal) s += /^[pbm]/.test(u[i + 1]?.c ?? "") ? "m" : "n";
  });
  return s ? s[0].toUpperCase() + s.slice(1) : word;
}

/** Latin text passes through unchanged. */
export const roman = (text: string) => text.replace(/[\u0900-\u097F]+/g, romanWord);
