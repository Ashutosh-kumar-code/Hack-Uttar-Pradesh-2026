import assert from "node:assert/strict";
import { test } from "node:test";
import { listingAloud, scriptOf, spellCode } from "../lib/aloud.ts";
import { runChecks } from "../lib/checks.ts";
import { roman } from "../lib/roman.ts";
import { DISTRICTS } from "../lib/districts.ts";
import { CRAFTS } from "../lib/crafts.ts";
import { codeFor, readCode } from "../lib/code.ts";
import { weave } from "../lib/motif.ts";
import { parseSpeech, readNumber } from "../lib/parse.ts";
import { addEntry, digest, fingerprint, logIntact, publicKeyOf, sealValid, sign } from "../lib/seal.ts";
import type { Passport } from "../lib/types.ts";
import { writeListing } from "../lib/write.ts";

test("all 75 districts, and crafts only point at real ones", () => {
  assert.equal(new Set(DISTRICTS.map((d) => d.key)).size, 75);
  const keys = new Set(DISTRICTS.map((d) => d.key));
  for (const c of CRAFTS) for (const h of c.home ?? []) assert.ok(keys.has(h), `${c.key}: ${h}`);
});

test("Hindi speech", () => {
  const f = parseSpeech("मेरा नाम सुनीता देवी है। यह रेशम की बनारसी साड़ी है, वाराणसी में हथकरघे पर बनी, बारह दिन लगे। कीमत आठ हज़ार पाँच सौ रुपये।");
  assert.deepEqual(f, { maker: "सुनीता देवी", craft: "banarasi-saree", district: "varanasi", material: "silk", technique: "handloom", days: 12, price: 8500, materialCost: null });
});

test("Hinglish speech from the brief", () => {
  const f = parseSpeech("Yeh resham ki saree hai, Varanasi mein bani, 12 din lage");
  assert.equal(f.craft, "saree");
  assert.equal(f.material, "silk");
  assert.equal(f.district, "varanasi");
  assert.equal(f.days, 12);
  assert.equal(f.maker, "");
  assert.equal(f.price, null);
});

test("weeks, ranges, digits, costs", () => {
  assert.equal(parseSpeech("do hafte lage").days, 14);
  assert.equal(parseSpeech("8-10 दिन लगे").days, 10);
  assert.equal(parseSpeech("१५ दिन").days, 15);
  assert.equal(parseSpeech("₹12,500 ka hai").price, 12500);
  const f = parseSpeech("लागत दो हज़ार रुपये, दाम 6000 रुपये");
  assert.equal(f.materialCost, 2000);
  assert.equal(f.price, 6000);
  assert.equal(readNumber(["एक", "लाख", "बीस", "हजार"]), 120000);
});

test("silence stays silent", () => {
  const f = parseSpeech("नमस्ते, कैसे हैं आप");
  assert.deepEqual(Object.values(f).filter(Boolean), []);
  assert.equal(writeListing(f).story.en, "");
});

test("a craft far from home is flagged", () => {
  const f = parseSpeech("बनारसी साड़ी आगरा में एक दिन में बनी");
  const bad = runChecks({ ...f, photo: null, voice: null, transcript: "x" }).filter((c) => !c.ok);
  assert.equal(bad.length, 3);
});

test("a form that contradicts the recording is flagged", () => {
  const transcript = "रेशम की बनारसी साड़ी, आगरा में बनी, 12 दिन";
  const p = { ...parseSpeech(transcript), transcript, photo: { url: "", hash: "" }, voice: null };
  assert.equal(runChecks({ ...p, district: "varanasi" }).filter((c) => !c.ok).length, 1);
  assert.equal(runChecks({ ...p, district: "varanasi", days: 20 }).filter((c) => !c.ok).length, 2);
});

test("tag numbers are read however they are typed", () => {
  for (const typed of ["GJVRPD8W", " gjvr pd8w ", "GJVR-PD8W", "gjvr–pd८w"]) assert.equal(readCode(typed), "GJVRPD8W");
  for (const typed of ["NAMUNA-1", "namuna 1", "Namuna1"]) assert.equal(readCode(typed), "NAMUNA-1");
  assert.equal(readCode(" - "), "");
});

test("one token, one tag number", () => {
  const numbers = Array.from({ length: 500 }, (_, i) => codeFor(String(i)));
  assert.equal(new Set(numbers).size, 500);
  assert.equal(codeFor("7"), numbers[7]);
  for (const n of numbers) assert.match(n, /^[A-HJKMNP-Z2-9]{8}$/);
});

const secret = "11".repeat(32);
const key = publicKeyOf(secret);
function sealed(): Passport {
  const f = parseSpeech("मेरा नाम सुनीता देवी है। रेशम की बनारसी साड़ी, वाराणसी, 12 दिन");
  let entries = addEntry([], { type: "created", at: "2026-12-20T10:00:00Z", by: "सुनीता देवी", note: "" });
  entries = addEntry(entries, { type: "verified", at: "2026-12-21T10:00:00Z", by: "Samiti", note: "" });
  const p: Passport = { ...f, ...writeListing(f), transcript: "", code: "ABC234", status: "verified", createdAt: "2026-12-20T10:00:00Z", photo: null, voice: null, entries, scans: 0, approval: { by: "Samiti", at: "2026-12-21T10:00:00Z", signature: "", publicKey: key } };
  p.approval!.signature = sign(p, secret);
  return p;
}

test("seal holds, and any edit breaks it", () => {
  const p = sealed();
  assert.ok(sealValid(p, key));
  assert.ok(!sealValid({ ...p, days: 13 }, key));
  assert.ok(!sealValid({ ...p, photo: { url: "/x", hash: digest("other") } }, key));
  assert.ok(!sealValid(p, publicKeyOf("22".repeat(32))));
  const log = p.entries.map((e) => ({ ...e }));
  log[0].by = "Someone else";
  assert.ok(!logIntact(log));
  assert.ok(!sealValid({ ...p, entries: log }, key));
});

test("weave is stable per record and changes with it", () => {
  const p = sealed();
  assert.deepEqual(weave(fingerprint(p)), weave(fingerprint({ ...p })));
  assert.notDeepEqual(weave(fingerprint(p)).rows, weave(fingerprint({ ...p, days: 13 })).rows);
});

test("read aloud: the listing as buyers see it, the tag number letter by letter", () => {
  const facts = parseSpeech("मेरा नाम सुनीता देवी है। यह रेशम की बनारसी साड़ी है, वाराणसी में बनी। बारह दिन लगे। कीमत आठ हज़ार रुपये।");
  const said = listingAloud({ ...facts, ...writeListing(facts) });
  assert.match(said.hi, /सुनीता देवी/);
  assert.match(said.hi, /कीमत 8000 रुपये।$/);
  assert.match(said.en, /Price: 8000 rupees\.$/);
  assert.equal(listingAloud({ title: { hi: "दरी", en: "Durrie" }, story: { hi: "", en: "" }, price: null }).en, "Durrie.");
  assert.equal(spellCode("N8BN"), "N, 8, B, N");
  assert.equal(scriptOf("फोटो साफ़ नहीं है"), "hi");
  assert.equal(scriptOf("Photo is blurry"), "en");
});

test("cost and price are heard without the word rupees", () => {
  const both = parseSpeech("रेशम की बनारसी साड़ी है, बारह दिन लगे। लागत तीन हज़ार। कीमत आठ हज़ार पाँच सौ रुपये।");
  assert.deepEqual([both.days, both.materialCost, both.price], [12, 3000, 8500]);
  assert.equal(parseSpeech("कीमत आठ हज़ार").price, 8000);
  const near = parseSpeech("लागत 2000 कीमत 6000");
  assert.deepEqual([near.materialCost, near.price], [2000, 6000]);
  const latin = parseSpeech("kimat 5000 hai, lagat 1500");
  assert.deepEqual([latin.price, latin.materialCost], [5000, 1500]);
  assert.equal(parseSpeech("दाम: ₹4,800").price, 4800);
  // Small counts next to these words are not money.
  const thread = parseSpeech("धागा दो किलो लगा");
  assert.deepEqual([thread.materialCost, thread.price], [null, null]);
});

test("names in Latin letters for the English page", () => {
  const cases = { "सुनीता देवी": "Sunita Devi", "शबनम बानो": "Shabnam Bano", "रामजतन प्रजापति": "Ramjatan Prajapati", "मीना देवी": "Meena Devi",
    "मोहम्मद ज़ुबैर": "Mohammad Zubair", "लक्ष्मी": "Lakshmi", "संदीप": "Sandip", "नमूना समिति (Sample)": "Namuna Samiti (Sample)", "Ravi Kumar": "Ravi Kumar" };
  for (const [hi, en] of Object.entries(cases)) assert.equal(roman(hi), en);
  const facts = parseSpeech("मेरा नाम शबनम बानो है। चिकनकारी, लखनऊ।");
  assert.match(writeListing(facts).story.en, /^This is the work of Shabnam Bano\./);
});

test("each craft is drawn in its own family, and tampering still shows", () => {
  const p = sealed();
  const look = (craft: string, q = p) => weave(fingerprint(q), craft);
  for (const craft of ["banarasi-saree", "chikankari", "black-pottery", "block-print"]) {
    assert.deepEqual(look(craft), look(craft, { ...p }));
    assert.notDeepEqual(look(craft).rows, look(craft, { ...p, days: 13 }).rows, craft);
  }
  assert.notDeepEqual(look("black-pottery").rows, look("block-print").rows);
  assert.equal(look("chikankari").yarn.main, "#ffffff");
  assert.equal(look("black-pottery").yarn.ground, "#17140f");
  assert.deepEqual(weave(fingerprint(p), "not-a-craft"), weave(fingerprint(p)));
});
