# Hunar Passport (हुनर पासपोर्ट)

A maker describes a handmade piece aloud in Hindi. It becomes a Hindi and English listing, a cooperative checks and seals it, and the buyer scans a QR tag to see who made it, where and how.

Built for Hack Uttar Pradesh 2026, track: ODOP & Cultural Heritage Tech.

<p>
  <img src="docs/screens/speak.png" width="200" alt="The maker speaks or types in Hindi">
  <img src="docs/screens/wage.png" width="200" alt="Review: price, private material cost, and earnings per day">
  <img src="docs/screens/passport.png" width="200" alt="The sealed passport a buyer sees">
  <img src="docs/screens/tampered.png" width="200" alt="One number changed: the seal breaks and the motif changes">
</p>

## How it works

1. **Speak** (`/new`): photo, then up to 60 seconds of speech. Facts are pulled from the words: name, craft, district, material, method, days, price. Anything not said stays blank.
2. **Check the price**: the form shows what the maker earns per day at that price.
3. **Review** (`/verify`): the cooperative hears the recording and sees questions worth asking, such as a craft rarely made in that district, or a form that contradicts the recording. It approves, or sends the record back with a note.
4. **Scan** (`/p/CODE`): the buyer's own browser verifies the seal. The printable tag is at `/p/CODE/tag`. If the QR will not scan, the printed number works at `/find`.

## For makers who do not read

Every screen that matters can be heard: the listing before it is sent ("what buyers will read"), the tag number letter by letter, the cooperative's note when a record comes back, and the story on the passport. It uses the phone's own voice (`speechSynthesis`), so it works offline when the phone has a Hindi voice. With no Hindi voice the Hindi button is hidden rather than read in an English accent (`components/Speak.tsx`).

## Weak networks

Listings are built from words on the phone itself. A finished passport is stored in IndexedDB before it is sent, and goes out when the network returns. The phone's secret token decides the tag number, so a repeated request cannot create a duplicate. After one visit with a connection, the maker's pages (`/new`, `/mine`, `/find`) open with none: a service worker (`public/sw.js`) keeps the pages and built files, never the data. The site can be added to the home screen (`app/manifest.ts`). Speech recognition itself needs a connection; typing does not.

## Architecture

![Maker's phone, Next.js server with Supabase and the cooperative desk, and the buyer's phone that checks the seal](docs/architecture.svg)

The cooperative's review desk:

![Review desk with a question about the district](docs/screens/desk.png)

## The seal

- Every visible fact, plus SHA-256 hashes of the photo and voice clip, goes into one fixed-order string (`lib/seal.ts`).
- On approval the server signs that string with Ed25519. The browser rebuilds the string from what it is showing, and checks the signature and both files.
- Each step (recorded, returned, corrected, sealed) is hash-linked to the one before it.
- The woven motif is drawn from the same fingerprint (`lib/motif.ts`), so a changed record is visible to the eye.

**What it does not prove.** The seal shows that a record is unchanged since a cooperative approved it. It cannot stop someone copying a tag onto another product; the scan count is only a hint of that. The public key is served by this site, so a buyer is trusting this site and the cooperative.

## Run it

```bash
npm install
npm run dev     # http://localhost:3000, reviewer PIN 2468
npm test
```

No keys are needed locally. Records go to `./data`. Speech uses the browser's recognition (Chrome or Edge, needs internet), or type instead.

## Deploy on Vercel

1. Create a Supabase project and run `supabase/schema.sql` in its SQL editor.
2. Run `npm run keys`.
3. Copy `.env.example` to `.env.local`, fill it in, and run `npm run check`. It names anything still missing.
4. Set the same variables on Vercel. `GEMINI_API_KEY` is optional.

Keep `SIGNING_KEY` private and unchanged. Changing it invalidates every passport already issued.

## Built with

Next.js, React, TypeScript, Supabase, noble-curves and noble-hashes, qrcode, zod. Fonts: Rozha One and Mukta (Google Fonts, OFL).
Speech: the browser's Web Speech API (recognition and read-aloud), or the Google Gemini API when a key is set. Facts are then read by the rule-based parser in `lib/parse.ts`.

The three passports marked "Sample" are invented for demonstration.
