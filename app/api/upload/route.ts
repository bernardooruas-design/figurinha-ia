import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { uploadImage } from "@/lib/storage";
import { validateImage, extensionForType } from "@/lib/imageValidation";
import type { UploadResult } from "@/types/figurinha";

// Sharp/Buffer work + storage require the Node runtime.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/upload
 * Accepts a multipart form with a single `file` field (the face photo),
 * validates it server-side, stores it in the `uploads` bucket and returns
 * its public URL.
 */
export async function POST(req: Request) {
  try {
    const form = await req.formData();
    const file = form.get("file");

    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { error: "Nenhuma imagem enviada." },
        { status: 400 }
      );
    }

    // Never trust the client — validate type + size on the server too.
    const validation = validateImage({ type: file.type, size: file.size });
    if (!validation.ok) {
      return NextResponse.json({ error: validation.message }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const ext = extensionForType(file.type);
    const path = `faces/${randomUUID()}.${ext}`;

    const stored = await uploadImage("uploads", path, buffer, file.type);

    const result: UploadResult = { url: stored.url, path: stored.path };
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    console.error("[/api/upload] error:", err);
    return NextResponse.json(
      { error: "Não foi possível enviar a foto. Tente novamente." },
      { status: 500 }
    );
  }
}
