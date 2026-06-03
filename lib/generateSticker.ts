import "server-only";
import sharp from "sharp";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { uploadImage } from "./storage";
import { escapeXml, todayStamp } from "./utils";
import {
  isOpenAIEnabled,
  generateCardWithOpenAI,
  type CardData,
  type FaceInput,
} from "./openaiImage";

/**
 * Card pipeline orchestrator.
 *
 * PRODUCTION (OpenAI enabled): GPT-Image-2 generates the FULL finished card
 * from the template + the child's face (see lib/openaiImage.ts). Code then does
 * the ONLY post-processing step: bake the diagonal "PREVIEW" watermark for the
 * preview variant. The final variant is the model output untouched.
 *
 * MOCK (no key / disabled): falls back to a local Sharp compositor that builds a
 * generic, logo-free card so the funnel still runs end-to-end in dev.
 *
 * NOTE ON MOCK FONTS: the mock's baked text uses the SVG engine's system
 * "sans-serif". Renders fine locally; if a serverless host ships without fonts,
 * embed a TTF via @font-face (base64). The OpenAI path is unaffected (text is
 * rendered by the model).
 */

const CARD_W = 768;
const CARD_H = 1024;

// Portrait window geometry (the framed photo area) — mock card only.
const WINDOW = { x: 146, y: 150, w: 476, h: 476, r: 28 };
const FRAME = 12;
const PORTRAIT = {
  x: WINDOW.x + FRAME,
  y: WINDOW.y + FRAME,
  size: WINDOW.w - FRAME * 2,
  r: 18,
};

export interface StickerInput {
  /** The child's uploaded face photo (URL or data URL). */
  faceUrl: string;
  childName: string;
  club?: string | null;
  weightKg?: number | null;
  heightCm?: number | null;
  /** Display date "DD-MM-YYYY". */
  birthDate?: string | null;
}

export interface StickerResult {
  previewCardUrl: string;
  finalCardUrl: string;
}

// ── Image loading helpers ────────────────────────────────────────────────────

/**
 * Load an image into a Buffer from a remote URL, a data URL, or a local
 * /public path. Returns null if it cannot be loaded.
 */
async function loadImageBuffer(url: string): Promise<Buffer | null> {
  try {
    if (url.startsWith("data:")) {
      const base64 = url.split(",")[1] ?? "";
      return Buffer.from(base64, "base64");
    }
    if (url.startsWith("http://") || url.startsWith("https://")) {
      const res = await fetch(url);
      if (!res.ok) return null;
      const ab = await res.arrayBuffer();
      return Buffer.from(ab);
    }
    const clean = url.replace(/^\//, "");
    const filePath = path.join(process.cwd(), "public", clean);
    return await readFile(filePath);
  } catch {
    return null;
  }
}

/** Load the face image plus a reliable mime type (sniffed if needed). */
async function loadFaceWithType(url: string): Promise<FaceInput | null> {
  const buffer = await loadImageBuffer(url);
  if (!buffer) return null;

  let type = "image/png";
  const dataMatch = url.match(/^data:([^;]+);/);
  if (dataMatch) {
    type = dataMatch[1];
  } else if (/\.jpe?g(\?|$)/i.test(url)) {
    type = "image/jpeg";
  } else if (/\.webp(\?|$)/i.test(url)) {
    type = "image/webp";
  } else if (/\.png(\?|$)/i.test(url)) {
    type = "image/png";
  } else {
    try {
      const fmt = (await sharp(buffer).metadata()).format;
      if (fmt === "jpeg") type = "image/jpeg";
      else if (fmt === "webp") type = "image/webp";
      else type = "image/png";
    } catch {
      /* keep default */
    }
  }
  return { buffer, type };
}

// ── Preview watermark (the ONLY code-side post-processing) ───────────────────

/** Diagonal repeated PREVIEW watermark sized to the given dimensions. */
function watermarkSvg(w: number, h: number): string {
  const fs = Math.max(28, Math.round(w * 0.055));
  const tileW = Math.round(w * 0.42);
  const tileH = Math.round(w * 0.26);
  return `
<svg width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <pattern id="wm" width="${tileW}" height="${tileH}" patternUnits="userSpaceOnUse"
      patternTransform="rotate(-30)">
      <text x="0" y="${fs}" font-family="sans-serif" font-weight="800" font-size="${fs}"
        fill="#FFFFFF" fill-opacity="0.34" letter-spacing="${Math.round(fs * 0.12)}">PREVIEW</text>
    </pattern>
  </defs>
  <rect x="${-w}" y="${-h}" width="${w * 3}" height="${h * 3}" fill="url(#wm)"/>
</svg>`;
}

/** Bake the diagonal "PREVIEW" watermark over any card PNG buffer. */
export async function addPreviewWatermark(card: Buffer): Promise<Buffer> {
  const meta = await sharp(card).metadata();
  const w = meta.width ?? 1024;
  const h = meta.height ?? 1536;
  return sharp(card)
    .composite([{ input: Buffer.from(watermarkSvg(w, h)), top: 0, left: 0 }])
    .png()
    .toBuffer();
}

// ── Mock card (local fallback) ───────────────────────────────────────────────

/** The decorative, generic card background as an SVG string. */
function backgroundSvg(data: StickerInput): string {
  const name = escapeXml((data.childName || "CRAQUE").toUpperCase());
  const club = data.club ? escapeXml(data.club.toUpperCase()) : "";
  const stamp = todayStamp();

  const metrics: string[] = [];
  if (data.birthDate) metrics.push(escapeXml(data.birthDate));
  if (data.heightCm) metrics.push(`${(data.heightCm / 100).toFixed(2)} M`);
  if (data.weightKg) metrics.push(`${data.weightKg} KG`);
  const metricsLine = metrics.join("  |  ");

  return `
<svg width="${CARD_W}" height="${CARD_H}" viewBox="0 0 ${CARD_W} ${CARD_H}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#19B8AA"/>
      <stop offset="1" stop-color="#0B7A74"/>
    </linearGradient>
    <linearGradient id="frame" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#FFE25A"/>
      <stop offset="1" stop-color="#FFD500"/>
    </linearGradient>
    <clipPath id="cardClip"><rect x="0" y="0" width="${CARD_W}" height="${CARD_H}" rx="40"/></clipPath>
  </defs>

  <g clip-path="url(#cardClip)">
    <rect x="0" y="0" width="${CARD_W}" height="${CARD_H}" fill="url(#bg)"/>

    <circle cx="80" cy="120" r="220" fill="#27C9B7" opacity="0.30"/>
    <circle cx="720" cy="60" r="180" fill="#0A6E69" opacity="0.45"/>
    <path d="M-40,760 C160,680 280,900 520,820 C640,780 760,860 820,820 L820,1064 L-40,1064 Z" fill="#0A6E69" opacity="0.55"/>
    <path d="M-40,840 C180,790 300,980 560,900 C700,860 800,940 820,910 L820,1064 L-40,1064 Z" fill="#5BCB6B" opacity="0.30"/>
    <g opacity="0.12" fill="#FFFFFF">
      <rect x="-60" y="40" width="900" height="10" transform="rotate(-18 384 60)"/>
      <rect x="-60" y="92" width="900" height="10" transform="rotate(-18 384 110)"/>
    </g>

    <text x="384" y="540" text-anchor="middle" font-family="sans-serif" font-weight="800"
      font-size="360" fill="#FFFFFF" opacity="0.06" letter-spacing="6">2026</text>

    <rect x="214" y="40" width="340" height="74" rx="16" fill="url(#frame)" stroke="#213F99" stroke-width="3"/>
    <g transform="translate(268,77)" fill="#213F99">
      <path d="M-16,-18 H16 V-6 C16,6 9,15 0,15 C-9,15 -16,6 -16,-6 Z"/>
      <path d="M-16,-14 C-26,-14 -26,2 -15,2" stroke="#213F99" stroke-width="5" fill="none"/>
      <path d="M16,-14 C26,-14 26,2 15,2" stroke="#213F99" stroke-width="5" fill="none"/>
      <rect x="-4" y="15" width="8" height="9"/>
      <rect x="-12" y="24" width="24" height="7" rx="2"/>
    </g>
    <text x="320" y="89" font-family="sans-serif" font-weight="800" font-size="38"
      fill="#213F99" letter-spacing="3">COPA 2026</text>

    <rect x="${WINDOW.x}" y="${WINDOW.y}" width="${WINDOW.w}" height="${WINDOW.h}" rx="${WINDOW.r}"
      fill="#0A5E5A" stroke="url(#frame)" stroke-width="${FRAME * 2}"/>
    <rect x="${WINDOW.x}" y="${WINDOW.y}" width="${WINDOW.w}" height="${WINDOW.h}" rx="${WINDOW.r}"
      fill="none" stroke="#213F99" stroke-width="3"/>

    <g transform="translate(596,176)">
      <circle r="40" fill="#FFFFFF"/>
      <circle r="35" fill="#1E8A3B"/>
      <path d="M0,-24 L26,0 L0,24 L-26,0 Z" fill="#FFD500"/>
      <circle r="11" fill="#213F99"/>
    </g>

    <rect x="146" y="688" width="476" height="86" rx="18" fill="url(#frame)" stroke="#213F99" stroke-width="3"/>
    <text x="384" y="748" text-anchor="middle" font-family="sans-serif" font-weight="800"
      font-size="52" fill="#213F99" letter-spacing="2"
      textLength="440" lengthAdjust="spacingAndGlyphs">${name}</text>

    ${
      metricsLine
        ? `<text x="384" y="818" text-anchor="middle" font-family="sans-serif" font-weight="700"
      font-size="26" fill="#FFFFFF" letter-spacing="1"
      textLength="456" lengthAdjust="spacingAndGlyphs">${metricsLine}</text>`
        : ""
    }

    ${
      club
        ? `<rect x="204" y="846" width="360" height="56" rx="16" fill="#213F99"/>
    <text x="384" y="884" text-anchor="middle" font-family="sans-serif" font-weight="800"
      font-size="28" fill="#FFFFFF" letter-spacing="2"
      textLength="320" lengthAdjust="spacingAndGlyphs">${club}</text>`
        : ""
    }

    <text x="40" y="980" font-family="sans-serif" font-weight="700" font-size="22"
      fill="#FFFFFF" opacity="0.85" letter-spacing="2">FIGURINHAS 2026</text>
    <text x="728" y="980" text-anchor="end" font-family="sans-serif" font-weight="700" font-size="20"
      fill="#FFFFFF" opacity="0.7" letter-spacing="1">${stamp}</text>

    <rect x="3" y="3" width="${CARD_W - 6}" height="${CARD_H - 6}" rx="38" fill="none"
      stroke="#FFFFFF" stroke-opacity="0.25" stroke-width="6"/>
  </g>
</svg>`;
}

async function buildRoundedPortrait(buf: Buffer): Promise<Buffer> {
  const maskSvg = `<svg width="${PORTRAIT.size}" height="${PORTRAIT.size}" xmlns="http://www.w3.org/2000/svg">
    <rect x="0" y="0" width="${PORTRAIT.size}" height="${PORTRAIT.size}" rx="${PORTRAIT.r}" fill="#fff"/>
  </svg>`;

  return sharp(buf)
    .resize(PORTRAIT.size, PORTRAIT.size, { fit: "cover", position: "top" })
    .composite([{ input: Buffer.from(maskSvg), blend: "dest-in" }])
    .png()
    .toBuffer();
}

/** Build the generic mock card (final, no watermark) using local Sharp. */
export async function composeMockCard(data: StickerInput): Promise<Buffer> {
  const bg = Buffer.from(backgroundSvg(data));
  const layers: sharp.OverlayOptions[] = [];

  const portraitBuf = await loadImageBuffer(data.faceUrl);
  if (portraitBuf) {
    const rounded = await buildRoundedPortrait(portraitBuf);
    layers.push({ input: rounded, top: PORTRAIT.y, left: PORTRAIT.x });
  }

  return sharp(bg).composite(layers).png().toBuffer();
}

// ── Orchestrator ─────────────────────────────────────────────────────────────

/**
 * Produce the final card (GPT-Image-2 in production, mock locally), bake the
 * preview watermark, upload both to the `generated` bucket and return the URLs.
 */
export async function generateSticker(
  figurinhaId: string,
  input: StickerInput
): Promise<StickerResult> {
  const cardData: CardData = {
    childName: input.childName,
    club: input.club,
    weightKg: input.weightKg,
    heightCm: input.heightCm,
    birthDate: input.birthDate,
  };

  let finalBuffer: Buffer;
  if (isOpenAIEnabled()) {
    const face = await loadFaceWithType(input.faceUrl);
    if (!face) throw new Error("Não foi possível carregar a foto enviada.");

    // Downscale + auto-orient the face before sending to GPT-Image-2. A phone
    // photo can be 8MB / several thousand px wide; the model only needs ~1024px,
    // so this trims upload + processing time (and token cost). `.rotate()` with
    // no args applies the EXIF orientation so sideways selfies come in upright.
    const optimizedFace = await sharp(face.buffer)
      .rotate()
      .resize(1024, 1024, { fit: "inside", withoutEnlargement: true })
      .jpeg({ quality: 88 })
      .toBuffer();

    finalBuffer = await generateCardWithOpenAI(
      { buffer: optimizedFace, type: "image/jpeg" },
      cardData
    );
  } else {
    finalBuffer = await composeMockCard(input);
  }

  const previewBuffer = await addPreviewWatermark(finalBuffer);

  const [previewStored, finalStored] = await Promise.all([
    uploadImage(
      "generated",
      `cards/${figurinhaId}/preview.png`,
      previewBuffer,
      "image/png"
    ),
    uploadImage(
      "generated",
      `cards/${figurinhaId}/final.png`,
      finalBuffer,
      "image/png"
    ),
  ]);

  return {
    previewCardUrl: previewStored.url,
    finalCardUrl: finalStored.url,
  };
}
