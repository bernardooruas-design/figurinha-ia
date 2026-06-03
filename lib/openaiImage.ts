import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";

/**
 * GPT-Image-2 card generation.
 *
 * The model receives TWO images — the card TEMPLATE (/template/template.png)
 * and the child's uploaded face — and returns the FULL finished card with the
 * child placed into the jersey. The only post-processing done in code is the
 * preview watermark (see lib/generateSticker.ts).
 *
 * Mock mode (no key / disabled) is handled upstream in generateSticker.ts,
 * which falls back to the local Sharp compositor so the funnel still runs.
 */

const ENABLE = process.env.ENABLE_OPENAI_IMAGE === "true";
const API_KEY = process.env.OPENAI_API_KEY;
// The user asked for "gpt-image-2"; override with OPENAI_IMAGE_MODEL if your
// account exposes a different id (e.g. "gpt-image-1").
const MODEL = process.env.OPENAI_IMAGE_MODEL || "gpt-image-2";
const SIZE = process.env.OPENAI_IMAGE_SIZE || "1024x1536"; // portrait card
// "low" is the fastest, "high" the slowest. "medium" is a good default balance.
const QUALITY = process.env.OPENAI_IMAGE_QUALITY || "medium";
const ENDPOINT = "https://api.openai.com/v1/images/edits";
const TEMPLATE_PATH = path.join(process.cwd(), "template", "template.png");

// Per-1M-token prices (USD) used to ESTIMATE the cost of each generation from
// the `usage` the API returns. Defaults match gpt-image-1 pricing — override via
// env if OpenAI changes prices or your model differs. Verify against
// https://openai.com/api/pricing/ — the billed amount is the source of truth.
const PRICE_TEXT_INPUT = Number(process.env.OPENAI_PRICE_TEXT_INPUT ?? 5);
const PRICE_IMAGE_INPUT = Number(process.env.OPENAI_PRICE_IMAGE_INPUT ?? 10);
const PRICE_IMAGE_OUTPUT = Number(process.env.OPENAI_PRICE_IMAGE_OUTPUT ?? 40);

interface ImageUsage {
  total_tokens?: number;
  input_tokens?: number;
  output_tokens?: number;
  input_tokens_details?: { text_tokens?: number; image_tokens?: number };
}

/** Compute the estimated USD cost of one generation from its token usage. */
export function estimateCostUsd(usage: ImageUsage | undefined): number {
  if (!usage) return 0;
  const textIn = usage.input_tokens_details?.text_tokens ?? 0;
  const imageIn = usage.input_tokens_details?.image_tokens ?? 0;
  const out = usage.output_tokens ?? 0;
  return (
    (textIn / 1e6) * PRICE_TEXT_INPUT +
    (imageIn / 1e6) * PRICE_IMAGE_INPUT +
    (out / 1e6) * PRICE_IMAGE_OUTPUT
  );
}

/** True only when the integration is explicitly enabled AND a key is present. */
export function isOpenAIEnabled(): boolean {
  return ENABLE && Boolean(API_KEY);
}

export interface CardData {
  childName: string;
  club?: string | null;
  weightKg?: number | null;
  heightCm?: number | null;
  /** Display date "DD-MM-YYYY". */
  birthDate?: string | null;
}

/**
 * The instruction sent to GPT-Image-2. Tells it to keep the template intact and
 * only add the child (and the name/data texts in the existing bands).
 */
export function buildCardPrompt(data: CardData): string {
  const name = (data.childName || "CRAQUE").toUpperCase();

  const dataParts: string[] = [];
  if (data.birthDate) dataParts.push(data.birthDate);
  if (data.heightCm) dataParts.push(`${(data.heightCm / 100).toFixed(2)} m`);
  if (data.weightKg) dataParts.push(`${data.weightKg} kg`);
  const dataLine = dataParts.join(" | ");
  const club = data.club ? data.club.toUpperCase() : "";

  return [
    "You are given TWO images. The FIRST image is a collectible football",
    "sticker card TEMPLATE. The SECOND image is a photo of a child's face.",
    "",
    "Task: add ONLY the child from the second photo into the template, as if",
    "the child were the player wearing the yellow Brazil jersey. Generate a",
    "realistic, friendly, front-facing head, face and neck of the SAME child,",
    "smiling, naturally connected to the jersey collar and shoulders so it",
    "looks like one person wearing the shirt. Preserve the child's identity,",
    "facial features, skin tone, hair and natural proportions.",
    "",
    "Keep the ENTIRE template design EXACTLY as it is: the teal background,",
    "the large green '26', the World Cup mark, the jersey, the Brazil flag,",
    "the side text and the bottom sponsor strip. Do not move, recolor, crop,",
    "stretch or redraw any of these elements. Add nothing except the person",
    "and the texts described below.",
    "",
    `In the lower name bar, write the player's name: "${name}".`,
    dataLine ? `In the thin data line under the name, write: "${dataLine}".` : "",
    club ? `In the club bar, write the club name: "${club}".` : "",
    "Use clean, legible, uppercase lettering consistent with the card style.",
    "",
    "Output a single, sharp, photorealistic collectible football sticker with",
    "studio lighting. No extra logos, no watermark, no frame or margin outside",
    "the card.",
  ]
    .filter(Boolean)
    .join("\n");
}

export interface FaceInput {
  buffer: Buffer;
  type: string; // image/png | image/jpeg | image/webp
}

function extForType(type: string): string {
  if (type.includes("jpeg") || type.includes("jpg")) return "jpg";
  if (type.includes("webp")) return "webp";
  return "png";
}

/**
 * Call GPT-Image-2's image edit endpoint with the template + the child's face
 * and return the finished card as a PNG buffer.
 */
export async function generateCardWithOpenAI(
  face: FaceInput,
  data: CardData
): Promise<Buffer> {
  if (!API_KEY) throw new Error("OPENAI_API_KEY ausente.");

  let template: Buffer;
  try {
    template = await readFile(TEMPLATE_PATH);
  } catch {
    throw new Error(
      "Template não encontrado em /template/template.png para a geração."
    );
  }

  const form = new FormData();
  form.append("model", MODEL);
  form.append("prompt", buildCardPrompt(data));
  form.append("size", SIZE);
  form.append("quality", QUALITY);
  form.append("n", "1");
  // Less restrictive moderation: slightly lower latency and fewer false refusals
  // on photos of children (which are the whole point of this app).
  form.append("moderation", "low");
  // Order matters: template first (base), then the child's face as reference.
  form.append(
    "image[]",
    new Blob([new Uint8Array(template)], { type: "image/png" }),
    "template.png"
  );
  form.append(
    "image[]",
    new Blob([new Uint8Array(face.buffer)], { type: face.type }),
    `face.${extForType(face.type)}`
  );

  // Image generation can take a while; guard with a generous timeout.
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 180_000);

  let res: Response;
  try {
    res = await fetch(ENDPOINT, {
      method: "POST",
      headers: { Authorization: `Bearer ${API_KEY}` },
      body: form,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timeout);
  }

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(
      `OpenAI images.edit falhou (${res.status}): ${detail.slice(0, 600)}`
    );
  }

  const json = (await res.json()) as {
    data?: Array<{ b64_json?: string }>;
    usage?: ImageUsage;
  };
  const b64 = json.data?.[0]?.b64_json;
  if (!b64) throw new Error("OpenAI não retornou imagem.");

  // Log exact token usage + an estimated cost for this generation.
  const u = json.usage;
  if (u) {
    const cost = estimateCostUsd(u);
    console.log(
      `[gpt-image] model=${MODEL} size=${SIZE} quality=${QUALITY} | ` +
        `tokens: text=${u.input_tokens_details?.text_tokens ?? 0} ` +
        `imageIn=${u.input_tokens_details?.image_tokens ?? 0} ` +
        `out=${u.output_tokens ?? 0} total=${u.total_tokens ?? 0} | ` +
        `est. cost: $${cost.toFixed(4)}`
    );
  }

  return Buffer.from(b64, "base64");
}
