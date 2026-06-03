import { NextResponse } from "next/server";
import { createFigurinha, getFigurinha } from "@/lib/db";
import { validateCreatePayload } from "@/lib/validation";
import type { CreateFigurinhaInput, GenerationResult } from "@/types/figurinha";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/figurinhas
 * Creates a figurinha record.
 * Body: { childName, club?, weightKg?, heightCm?, originalPhotoUrl? }
 * Returns: { id, status }
 */
export async function POST(req: Request) {
  try {
    const body = (await req.json()) as Partial<CreateFigurinhaInput>;

    const errors = validateCreatePayload(body);
    if (Object.keys(errors).length > 0) {
      return NextResponse.json({ errors }, { status: 422 });
    }

    const figurinha = await createFigurinha({
      childName: String(body.childName).trim(),
      club: body.club ? String(body.club).trim() : null,
      weightKg: body.weightKg != null ? Number(body.weightKg) : null,
      heightCm: body.heightCm != null ? Number(body.heightCm) : null,
      birthDate: body.birthDate ? String(body.birthDate) : null,
      email: body.email ? String(body.email).trim() : null,
      originalPhotoUrl: body.originalPhotoUrl ?? null,
    });

    return NextResponse.json(
      { id: figurinha.id, status: figurinha.status },
      { status: 201 }
    );
  } catch (err) {
    console.error("[POST /api/figurinhas] error:", err);
    return NextResponse.json(
      { error: "Não foi possível criar a figurinha." },
      { status: 500 }
    );
  }
}

/**
 * GET /api/figurinhas?id=<uuid>
 * Returns the generation status + URLs for polling from the client.
 * (A REST-style /api/figurinhas/[id] route also exists.)
 */
export async function GET(req: Request) {
  try {
    const id = new URL(req.url).searchParams.get("id");
    if (!id) {
      return NextResponse.json(
        { error: "Parâmetro 'id' é obrigatório." },
        { status: 400 }
      );
    }

    const figurinha = await getFigurinha(id);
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
    console.error("[GET /api/figurinhas] error:", err);
    return NextResponse.json(
      { error: "Não foi possível carregar a figurinha." },
      { status: 500 }
    );
  }
}
