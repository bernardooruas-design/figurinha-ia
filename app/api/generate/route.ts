import { NextResponse } from "next/server";
import { getFigurinha, updateFigurinha } from "@/lib/db";
import { generateSticker } from "@/lib/generateSticker";
import { formatCardDate } from "@/lib/validation";
import type { GenerationResult } from "@/types/figurinha";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
// GPT-Image-2 can take 30-90s. Vercel Hobby caps at 60s; Pro allows up to 300.
export const maxDuration = 300;

/**
 * POST /api/generate
 * Body: { figurinhaId }
 *
 * Pipeline:
 *   1. Load figurinha, set status = generating
 *   2. generateSticker(): GPT-Image-2 produces the full card from the template
 *      + the child's face (mock compositor when OpenAI is disabled), then code
 *      bakes the preview watermark and uploads preview + final.
 *   3. Persist URLs, set status = ready
 * On any failure: set status = failed and return an error.
 */
export async function POST(req: Request) {
  let figurinhaId: string | undefined;

  try {
    const body = (await req.json()) as { figurinhaId?: string };
    figurinhaId = body.figurinhaId;

    if (!figurinhaId) {
      return NextResponse.json(
        { error: "figurinhaId é obrigatório." },
        { status: 400 }
      );
    }

    const figurinha = await getFigurinha(figurinhaId);
    if (!figurinha) {
      return NextResponse.json(
        { error: "Figurinha não encontrada." },
        { status: 404 }
      );
    }

    if (!figurinha.original_photo_url) {
      return NextResponse.json(
        { error: "Foto do craque ausente para a geração." },
        { status: 422 }
      );
    }

    await updateFigurinha(figurinhaId, { status: "generating" });

    // GPT-Image-2 generates the full card (template + face); code only adds the
    // preview watermark. Falls back to the local mock compositor if disabled.
    const { previewCardUrl, finalCardUrl } = await generateSticker(figurinhaId, {
      faceUrl: figurinha.original_photo_url,
      childName: figurinha.child_name,
      club: figurinha.club,
      weightKg: figurinha.weight_kg,
      heightCm: figurinha.height_cm,
      birthDate: formatCardDate(figurinha.birth_date),
    });

    // Persist results (generated_portrait_url holds the AI-produced final card)
    const updated = await updateFigurinha(figurinhaId, {
      status: "ready",
      generated_portrait_url: finalCardUrl,
      preview_card_url: previewCardUrl,
      final_card_url: finalCardUrl,
    });

    const result: GenerationResult = {
      id: updated.id,
      status: updated.status,
      previewCardUrl: updated.preview_card_url,
      finalCardUrl: updated.final_card_url,
      generatedPortraitUrl: updated.generated_portrait_url,
    };
    return NextResponse.json(result);
  } catch (err) {
    console.error("[POST /api/generate] error:", err);
    if (figurinhaId) {
      try {
        await updateFigurinha(figurinhaId, { status: "failed" });
      } catch {
        /* swallow secondary failure */
      }
    }
    return NextResponse.json(
      { error: "Falha ao gerar a figurinha. Tente novamente." },
      { status: 500 }
    );
  }
}
