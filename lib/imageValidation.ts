/**
 * Shared image upload constraints + validation helpers.
 * Used both client-side (before showing a preview) and server-side
 * (in the upload route, which must never trust the client).
 */

export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024; // 8MB
export const MAX_UPLOAD_MB = 8;

export const ACCEPTED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export type AcceptedImageType = (typeof ACCEPTED_IMAGE_TYPES)[number];

export interface ImageValidationError {
  ok: false;
  message: string;
}
export interface ImageValidationOk {
  ok: true;
}
export type ImageValidationResult = ImageValidationOk | ImageValidationError;

/** Map a mime type to a file extension for storage keys. */
export function extensionForType(type: string): string {
  switch (type) {
    case "image/jpeg":
      return "jpg";
    case "image/png":
      return "png";
    case "image/webp":
      return "webp";
    default:
      return "bin";
  }
}

/**
 * Validate a file's type + size. Works for both the browser `File` object
 * and a server-side `{ type, size }` descriptor.
 */
export function validateImage(file: {
  type: string;
  size: number;
}): ImageValidationResult {
  if (!ACCEPTED_IMAGE_TYPES.includes(file.type as AcceptedImageType)) {
    return {
      ok: false,
      message: "Envie uma imagem JPG, PNG ou WEBP.",
    };
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return {
      ok: false,
      message: `A imagem é muito grande. O limite é de ${MAX_UPLOAD_MB}MB.`,
    };
  }
  if (file.size <= 0) {
    return { ok: false, message: "Arquivo de imagem inválido." };
  }
  return { ok: true };
}
