# Tailored CV (MVP)

Enter your career once, get an honest, tailored CV for every job listing, free.

Next.js 16 (App Router, TypeScript, Tailwind) + Supabase + Claude API, deployed on Vercel.

## What's in the MVP

| Screen | Route | Notes |
|---|---|---|
| Landing | `/` | Headline promise, before/after sample, language picker |
| Build your profile | `/build` | AI chat interviewer, CV upload (PDF/DOCX/TXT), guided LinkedIn data-export import |
| Profile editor | `/profile` | Roles, achievements (with "Make it measurable" quantifier), skills, education, certifications, extras, completeness meter, export/delete |
| Tailor a CV | `/tailor` | Paste listing text or URL, decode requirements, pick CV language and template, generate |
| Result | `/tailor` | Preview, fit score, why-picked notes, reworded lines highlighted with revert, ATS check, free PDF |

## Hybrid engine

Code does the work that has to be cheap and reliable; AI only rewords and chats.

- `src/lib/engine/listing.ts` parses a listing: title, seniority, must-have / nice-to-have keywords, language. No AI.
- `src/lib/engine/tailor.ts` scores every achievement against the requirements (keywords + synonyms + recency + numbers), selects the best items to fit the target length, ranks skills, computes the fit score and the ATS check (plain-text render + keyword coverage).
- `src/lib/ai/features.ts` calls Claude (Haiku-class for the free tier) only to reword the selected bullets into the listing's vocabulary and chosen language, run the chat builder and quantifier, and parse uploaded CVs.
- `src/lib/engine/verify.ts` is the honesty check: any reworded line that introduces a number or proper noun not in the user's profile falls back to the original wording.
- If the API key is missing, the free cap is reached or the call fails, the CV is still built with the original wording, and fit score, ATS check and PDF keep working.
- Imported items (CV upload, LinkedIn) arrive unconfirmed and never reach a CV until the user confirms them.

PDFs are rendered in the browser with `@react-pdf/renderer` using bundled Noto fonts (Latin, Greek, Cyrillic), so downloads cost nothing server-side.

## Languages

Interface and CV output: EN, ES, FR, DE, IT, PT, NL, PL, EL. English and Greek have the full interface; the other seven have the main screens and all CV headings, with English fallback for the rest. The CV language is chosen per CV and the AI rewords into it.

## Setup

```bash
npm install
cp .env.example .env.local   # fill in what you have; everything is optional for local dev
npm run dev
```

Tests: `npx vitest run`. Lint: `npm run lint`. Build: `npm run build`.

### Supabase

1. Create a project (EU region for GDPR).
2. Run `supabase/migrations/0001_init.sql` in the SQL editor.
3. Authentication → Providers: enable **LinkedIn (OIDC)**, **Google** and **Azure (Microsoft)** with client IDs/secrets from each developer console. Redirect URL for each: `https://<project>.supabase.co/auth/v1/callback`.
4. Authentication → URL configuration: site URL = your Vercel domain; add `https://<domain>/auth/callback` to redirect URLs.
5. Copy the URL, anon key and service-role key into the env vars.

### Vercel

Import the repo, set the env vars from `.env.example`, deploy.

## Known gaps (next phase)

- Embedding-based semantic matching (pgvector) is not in yet; matching uses keywords + a synonym list.
- Saved CV version history, regional formats, ads/consent banner and Stripe are phase 3.
- A CAPTCHA on anonymous generation is not added yet; per-IP and per-user daily caps are.
