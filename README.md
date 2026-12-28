# Hunar Passport · हुनर पासपोर्ट

A maker talks about a handmade piece in Hindi. That becomes a Hindi and English listing. A cooperative that knows the maker checks it and seals it. A buyer scans the QR tag on the product and sees who made it, where, how many days it took, and whether the record has been changed since.

Hack Uttar Pradesh 2026 · Track: ODOP & Cultural Heritage Tech

<p>
  <img src="docs/screens/speak.png" width="200" alt="The maker speaks or types in Hindi">
  <img src="docs/screens/wage.png" width="200" alt="Review: price, private material cost, and earnings per day">
  <img src="docs/screens/passport.png" width="200" alt="The sealed passport a buyer sees">
  <img src="docs/screens/tampered.png" width="200" alt="One number changed: the seal breaks and the motif changes">
</p>

## The problem

In a photo, a handloom Banarasi saree and a powerloom copy look the same. A listing can say "handmade" and nothing lets the buyer check it. The maker's name, district and days of work usually don't reach the buyer at all. And most listing tools expect the seller to read and type, often in English.

## What it does

| Step | Page | What happens |
|---|---|---|
| Speak | `/new` | Photo, then up to 60 s of Hindi speech (or typing). Name, craft, district, material, method, days, price and material cost are pulled out of the words. Anything not said stays blank; nothing is guessed. |
| Check | `/new` | The listing appears in Hindi and English, with what this price earns per day. The phone can read the listing aloud before it is sent. |
| Review | `/verify` | The cooperative signs in with its PIN, hears the maker's recording, and sees questions worth asking: a craft rarely made in that district, a form that says something different from the recording, a missing photo. It approves, or sends it back with a note. |
| Scan | `/p/CODE` | The buyer's browser checks the seal itself. The printable tag is `/p/CODE/tag`. If the QR is torn, the printed number works at `/find`. |
| My work | `/mine` | The maker sees each piece: waiting, sent back (with the note, which can be heard), or sealed. |

Every page works in Hindi and English, switchable with one tap.

## Approach

**Facts from speech without an LLM.** `lib/parse.ts` is a rule-based parser for Hindi, Hinglish and English: Hindi number words ("आठ हज़ार पाँच सौ" = 8500), days and weeks, "लागत" vs "कीमत", all 75 UP districts, 17 crafts with the districts each comes from. I chose rules over a language model on purpose: it runs on the phone with no network, it costs nothing, and it never invents a fact the maker did not say. Speech to text is the browser's Web Speech API; if a Gemini key is set, the server transcribes the audio instead.

**A seal the buyer can check.** On approval the server signs every visible fact, plus SHA-256 hashes of the photo and voice clip, with Ed25519 (`lib/seal.ts`). The passport page rebuilds the same string in the buyer's browser and verifies the signature and both files. Each step (recorded, sent back, corrected, sealed) is hash-linked to the one before it.

**A motif from the record.** Each passport has a woven motif drawn from its fingerprint (`lib/motif.ts`), in the style of its craft: rows of butis with a temple border for sarees, white flowers on soft cloth for chikankari, rings for pottery and brass, a jaali lattice for woodwork and block print. Change one letter of the record and the motif changes, so even someone who does not read can see that a record was altered.

**Weak networks.** A finished passport is saved in IndexedDB before it is sent and goes by itself when the network returns (`components/outbox.ts`, `components/Sender.tsx`). The phone's secret token decides the tag number, so repeated sends never make a duplicate. After one visit online, a service worker (`public/sw.js`) keeps the maker's pages so they open with no signal; it never stores passport data. The site can be added to the home screen.

**For makers who do not read.** The listing, the tag number (letter by letter) and the cooperative's note can all be heard, with the phone's own voice (`components/Speak.tsx`). With no Hindi voice on the phone, the Hindi button is hidden rather than read in an English accent.

**What the seal does not prove.** It shows the record is unchanged since the cooperative approved it. It cannot stop someone copying a tag onto another product; the scan count is only a hint of that. The public key is served by this site, so a buyer is trusting this site and the cooperative.

## Architecture

![Maker's phone, Next.js server with Supabase and the cooperative desk, and the buyer's phone that checks the seal](docs/architecture.svg)

The cooperative's review desk:

![Review desk with a question about the district](docs/screens/desk.png)

## Database

**Supabase** (PostgreSQL + Storage) in production. On your own machine no database is needed: records and files go to `./data`.

`supabase/schema.sql` creates everything, run once in the Supabase SQL Editor:

| What | Purpose |
|---|---|
| `passports` table | `code` (tag number, primary key), `status` (`pending` / `returned` / `verified`), `created_at`, `owner_hash` (hash of the maker's secret token), `scans`, `data` (the full record as `jsonb`) |
| Row level security | Enabled with no policies, so the public key can do nothing. Only the server, with the secret key, reads and writes. |
| `count_scan(code)` | Adds one to a sealed passport's scan count. Only the service role may call it. |
| `media` bucket | Public storage for photos and voice clips, so a buyer's phone can load and hash them. |

## Environment variables

Copy `.env.example` to `.env.local` and fill it in. On your own machine all of these can stay empty; on Vercel all seven are required.

| Variable | What it is | Where it comes from |
|---|---|---|
| `SIGNING_KEY` | Ed25519 private key that seals passports | `npm run keys`. Never change it after launch: every passport already issued would stop verifying. |
| `SESSION_SECRET` | Signs the cooperative's login cookie | `npm run keys` |
| `VERIFIER_NAME` | The cooperative's name, printed on every sealed passport | You decide |
| `VERIFIER_PIN` | PIN for the review desk, at least 6 characters | You decide |
| `SUPABASE_URL` | Project URL, e.g. `https://xxxx.supabase.co` | Supabase → Settings → Data API |
| `SUPABASE_SERVICE_ROLE_KEY` | The **secret** key (`sb_secret_…`), not the publishable one | Supabase → Settings → API Keys |
| `NEXT_PUBLIC_SITE_URL` | The live https:// address, printed inside every QR code | Your Vercel URL, after the first deploy |

Optional: `GEMINI_API_KEY` (server-side Hindi transcription) and `GEMINI_MODEL` (default `gemini-flash-latest`). Without them the browser does the listening.

`npm run check` reads `.env.local` and tells you what is missing or wrong, including a public key pasted by mistake. It prints names only, never values.

## Run it locally

Needs Node.js 22 or newer.

```bash
npm install
npm run dev        # http://localhost:3000
```

No keys needed. With `VERIFIER_PIN` empty, the review desk PIN is `2468`. Speech recognition works in Chrome and Edge (it needs internet); typing always works.

| Script | Does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build and server |
| `npm test` | Unit tests: parser, seal, motif, names, tag numbers |
| `npm run typecheck` | TypeScript check |
| `npm run keys` | Prints a fresh `SIGNING_KEY` and `SESSION_SECRET` |
| `npm run check` | Checks the deployment settings and the Supabase setup |

## Deploy (Supabase + Vercel)

1. Create a Supabase project (free plan is enough; region Mumbai is closest).
2. SQL Editor → paste all of `supabase/schema.sql` → Run.
3. `npm run keys`, then fill `.env.local` as in the table above (leave `NEXT_PUBLIC_SITE_URL` for now).
4. `npm run check` until only `NEXT_PUBLIC_SITE_URL` is left.
5. Import the GitHub repo in Vercel and add the same variables under Settings → Environment Variables. Deploy.
6. Put the Vercel URL in `NEXT_PUBLIC_SITE_URL` (Vercel and `.env.local`) and redeploy, since `NEXT_PUBLIC_` values are built in.

Keep `SIGNING_KEY`, `SESSION_SECRET` and the Supabase secret key private.

## Project layout

```
app/              pages (/, /new, /mine, /verify, /find, /p/[code], /p/[code]/tag) and API routes
app/api/          listen, passports, passports/[code], …/decision, …/scan, session
components/       Maker, Recorder, Reviewer, SealCheck, Speak, Weave, outbox (IndexedDB), Sender
lib/              parse (speech → facts), write (listing text), seal (Ed25519), motif, roman (names),
                  checks (reviewer questions), districts, crafts, store (Supabase or ./data)
public/sw.js      service worker for offline pages
supabase/         schema.sql
scripts/          keys.mjs, check.mjs
tests/            unit tests
```

## API

| Route | Method | Who |
|---|---|---|
| `/api/passports` | POST | Maker creates a passport. Needs the phone's token in `x-owner-token`. Repeats are safe. |
| `/api/passports/[code]` | GET, PUT | Maker reads or corrects their own record (same token). A sealed record cannot be edited. |
| `/api/passports/[code]/decision` | POST | Cooperative approves or sends back (signed in). |
| `/api/passports/[code]/scan` | POST | Counts a scan of a sealed passport. |
| `/api/session` | POST, DELETE | Cooperative signs in with the PIN (rate-limited) / signs out. |
| `/api/listen` | POST | Audio to text through Gemini, only when a key is set. |

## Built with

Open-source packages and public APIs used:

- [Next.js](https://nextjs.org) 16 and [React](https://react.dev) 19, MIT
- [TypeScript](https://www.typescriptlang.org), Apache-2.0
- [Supabase](https://supabase.com) and [supabase-js](https://github.com/supabase/supabase-js), MIT: database and file storage
- [@noble/curves](https://github.com/paulmillr/noble-curves) and [@noble/hashes](https://github.com/paulmillr/noble-hashes), MIT: Ed25519 and SHA-256
- [qrcode](https://github.com/soldair/node-qrcode), MIT: QR tags
- [zod](https://zod.dev), MIT: request validation
- Fonts: [Rozha One](https://fonts.google.com/specimen/Rozha+One) and [Mukta](https://fonts.google.com/specimen/Mukta), SIL Open Font License
- Browser Web Speech API (speech recognition and read-aloud)
- [Google Gemini API](https://ai.google.dev), optional, for server-side transcription

The three passports marked "Sample" (नमूना) are invented for the demo; the people named in them are not real.
