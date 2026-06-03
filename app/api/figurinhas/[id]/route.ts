import { NextResponse } from "next/server";
import { getFigurinha } from "@/lib/db";
import type { GenerationResult } from "@/types/figurinha";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/figurinhas/:id
 * REST-style status endpoint. Returns the figurinha status + card URLs.
 */
export async function GET(
  _req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const figurinha = await getFigurinha(params.id);
    if (!figurinha) {
      return NextResponse.json(
        { error: "Figurinha não encontrada." },
        { status: 404 }
      );
    }

    const result: GenerationResult = {
      id: figurinha.id,
      status: figurinha.status,
      previewCardUrl: figurinha.preview_card_url,
      finalCardUrl: figurinha.final_card_url,
      generatedPortraitUrl: figurinha.generated_portrait_url,
    };
    return NextResponse.json(result);
  } catch (err) {
    console.error("[GET /api/figurinhas/:id] error:", err);
    return NextResponse.json(
      { error: "Não foi possível carregar a figurinha." },
      { status: 500 }
    );
  }
}
