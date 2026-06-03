# Figurinha da Copa 2026 ⚽

Mobile-first MVP that turns a child's photo into a personalized World-Cup-style
football **figurinha** (collectible sticker/card). Built with Next.js (App
Router) + TypeScript + Tailwind + Supabase, with a server-side **Sharp**
compositor and a clean seam for a future **OpenAI GPT-Image-2** integration.

The funnel recreates the reference screenshots in [`/example`](./example):

`Landing → Nome + Foto → Carregando foto → Nascimento + E-mail → Clube + Dados → Confirmação → Gerando → Resultado/Pagamento`

---

## ✨ Funnel / flow

| Phase | Screen |
|------|--------|
| `/` | Landing page (hero card stack, CTA **INICIAR**) |
| `/criar` step 1 | Child name + face photo (inline preview, "AVISO" guidance modal). **PRÓXIMO →** triggers the loading screen |
| loading | "CARREGANDO FOTO" with meme GIF + fake progress (also covers the photo upload) |
| `/criar` step 2 | "DATA DE NASCIMENTO" (dia/mês/ano) + "SEU MELHOR E-MAIL" |
| `/criar` step 3 | Clube (dropdown) + peso + altura |
| `/criar` step 4 | "CONFIRA SEUS DADOS" confirmation |
| generating | "GERANDO SUA FIGURINHA" vertical video + progress |
| final | "GOOLL!" watermarked preview + price + testimonials |

All user-facing copy is in **Portuguese (BR)**.

---

## 🗂️ Project structure

```
app/
  layout.tsx                 # fonts (Anton + Nunito) + global shell
  page.tsx                   # landing (/)
  criar/page.tsx             # multi-step funnel (/criar)
  globals.css
  api/
    upload/route.ts          # POST  – validate + store face photo
    figurinhas/route.ts      # POST create, GET ?id= status
    figurinhas/[id]/route.ts # GET    – REST status
    generate/route.ts        # POST   – portrait → compose → store → save
components/
  LandingPage.tsx  CreateFlow.tsx  StepLayout.tsx  ProgressBar.tsx
  UploadPhotoBox.tsx  LoadingCard.tsx  GeneratingCard.tsx
  ConfirmDataCard.tsx  FinalResult.tsx  StickerPreview.tsx
  Modal.tsx  Button.tsx  Input.tsx
lib/
  supabaseClient.ts          # browser (anon) client
  supabaseAdmin.ts           # server (service role) client + config check
  storage.ts                 # upload abstraction (public URL today / signed later)
  db.ts                      # figurinhas repo (Supabase OR in-memory fallback)
  generateSticker.ts         # Sharp/SVG 768x1024 card compositor (+ watermark)
  openaiImage.ts             # generatePortrait() — MOCK today, GPT-Image-2 TODO
  imageValidation.ts         # type/size rules (8MB, jpg/png/webp)
  validation.ts              # field validation (PT-BR messages)
  clubs.ts                   # Brazilian clubs for the dropdown
  utils.ts
types/figurinha.ts
supabase/
  migrations/0001_figurinhas.sql
  storage-setup.sql
public/assets/                # modal example, testimonials (drop gerando.mp4 here)
```

> **Runs with zero backend config.** If Supabase env vars are absent the app
> falls back to an in-memory store + base64 data-URL "storage" so you can click
> through the entire funnel locally. Add Supabase env vars to persist for real.

---

## 🚀 Run locally

```bash
npm install
cp .env.example .env.local   # optional for the local fallback; required for Supabase
npm run dev
# open http://localhost:3000
```

Other scripts: `npm run build`, `npm run start`, `npm run typecheck`, `npm run lint`.

> Add your vertical promo video at `public/assets/gerando.mp4` (and optionally
> `gerando.webm`) for the "GERANDO" screen. Without it, an animated gradient
> placeholder shows.

---

## 🔐 Environment variables

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-public-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key   # server only — never exposed
SUPABASE_BUCKET_UPLOADS=uploads
SUPABASE_BUCKET_GENERATED=generated

OPENAI_API_KEY=                # for the future GPT-Image-2 integration
ENABLE_OPENAI_IMAGE=false      # keep false → portrait generation stays mocked
```

The service role key is only ever read in server-only modules (`supabaseAdmin.ts`
is guarded by `import "server-only"`), so it never reaches the browser bundle.

---

## 🗄️ Supabase setup

1. Create a project at [supabase.com](https://supabase.com).
2. **Database** → SQL Editor → run the migrations in order:
   [`0001_figurinhas.sql`](./supabase/migrations/0001_figurinhas.sql) then
   [`0002_birthdate_email.sql`](./supabase/migrations/0002_birthdate_email.sql).
   - Creates the `figurinhas` table (+ `birth_date`/`email`), the `updated_at`
     trigger, and enables **deny-by-default RLS** (no policies for
     anon/authenticated; all access is via the server's service-role key).
3. **Storage** → run [`supabase/storage-setup.sql`](./supabase/storage-setup.sql)
   (or create the buckets in the dashboard):
   - `uploads` — user face photos
   - `generated` — generated portraits + composed cards
   - Both **public** for the MVP. (The file documents how to switch to private
     buckets + signed URLs later.)
4. Copy the API keys from **Settings → API** into `.env.local`.

---

## 🧩 Database schema (`figurinhas`)

| column | type | notes |
|---|---|---|
| id | uuid PK | `gen_random_uuid()` |
| child_name | text | not null |
| club | text | |
| weight_kg | integer | |
| height_cm | integer | |
| birth_date | date | from the dia/mês/ano step (shown on the card) |
| email | text | "seu melhor e-mail" (for delivery/regulamento) |
| original_photo_url | text | uploaded face photo |
| generated_portrait_url | text | output of `generatePortrait()` |
| preview_card_url | text | watermarked card |
| final_card_url | text | clean card (unlocked after payment, later) |
| status | text | `draft · photo_uploaded · generating · ready · failed · paid` |
| payment_status | text | `unpaid · paid` |
| created_at / updated_at | timestamptz | trigger keeps `updated_at` fresh |

---

## 🎨 Image generation & composition

The card image is produced by **GPT-Image-2**; code only adds the preview
watermark.

### GPT-Image-2 — `lib/openaiImage.ts`
`generateCardWithOpenAI(face, data)` calls OpenAI's `POST /v1/images/edits` with
**two images** — the card **template** ([`/template/template.png`](./template))
and the child's uploaded **face** — and the prompt from `buildCardPrompt()`. The
model returns the FULL finished card (the child placed into the jersey + the
name/data texts in the template's bands), as a PNG buffer.

- Enable with `ENABLE_OPENAI_IMAGE=true` + `OPENAI_API_KEY`.
- Tune `OPENAI_IMAGE_MODEL` (default `gpt-image-2`), `OPENAI_IMAGE_SIZE`
  (default `1024x1536`), `OPENAI_IMAGE_QUALITY` (default `high`).
- The template is read from disk at runtime; it's bundled into the
  `/api/generate` serverless function via `outputFileTracingIncludes` in
  `next.config.mjs`. **To change the card art, just replace
  `/template/template.png`** (and tweak the prompt if needed).

### Orchestration + watermark — `lib/generateSticker.ts`
`generateSticker(figurinhaId, input)`:
1. **final** = GPT-Image-2 output (or, if OpenAI is disabled, a local **mock**
   compositor that builds a generic logo-free 768×1024 card so dev still works).
2. **preview** = `addPreviewWatermark(final)` — bakes a diagonal repeated
   `PREVIEW` watermark (the ONLY code-side post-processing), sized to the image.
3. Uploads both to the `generated` bucket; `/api/generate` saves the URLs.

> The mock card's baked text uses the SVG engine's system `sans-serif`. The
> GPT-Image-2 path is unaffected (text is rendered by the model). `/api/generate`
> sets `maxDuration = 300` since image generation can take 30–90s (Vercel Hobby
> caps at 60s — use Pro for the real model).

---

## 🔌 API routes

| Method | Route | Body / Query | Returns |
|---|---|---|---|
| POST | `/api/upload` | multipart `file` | `{ url, path }` |
| POST | `/api/figurinhas` | `{ childName, club?, weightKg?, heightCm?, originalPhotoUrl? }` | `{ id, status }` |
| GET | `/api/figurinhas?id=` / `/api/figurinhas/:id` | — | `{ id, status, previewCardUrl, finalCardUrl, generatedPortraitUrl }` |
| POST | `/api/generate` | `{ figurinhaId }` | generation result (sets `ready`/`failed`) |

---

## 💳 Payment (not in this MVP)

The final screen shows the watermarked preview and a CTA. **RECEBER MINHA
FIGURINHA** currently shows `alert("Pagamento será integrado em breve.")`.

**TODO — future Mercado Pago integration**
1. Create a checkout/preference when the CTA is clicked.
2. Add a `/api/webhooks/mercadopago` route; on approval set
   `payment_status = 'paid'` and `status = 'paid'`.
3. Only then expose `final_card_url` (the non-watermarked card) for download.

---

## ☁️ Deploy to Vercel

1. Push to GitHub and import the repo in Vercel.
2. Add the env vars above in **Project → Settings → Environment Variables**.
3. Deploy. Sharp runs on Vercel's Node runtime (the API routes set
   `runtime = "nodejs"`); `/api/generate` sets `maxDuration = 60`.
