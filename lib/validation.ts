/**
 * Field validation shared by the client form and the API routes.
 * Messages are in Portuguese (BR) for direct display to the user.
 */

export const LIMITS = {
  nameMin: 2,
  weightMin: 5,
  weightMax: 120,
  heightMin: 40,
  heightMax: 220,
} as const;

export type FieldErrors = Record<string, string>;

export function validateName(name: string): string | null {
  const trimmed = name.trim();
  if (trimmed.length < LIMITS.nameMin) {
    return "Digite o nome completo do craque (mín. 2 letras).";
  }
  return null;
}

export function validateClub(club: string): string | null {
  if (!club.trim()) return "Escolha o clube do coração.";
  return null;
}

export function validateWeight(weight: number | null): string | null {
  if (weight == null || Number.isNaN(weight)) return "Informe o peso.";
  if (weight < LIMITS.weightMin || weight > LIMITS.weightMax) {
    return `O peso deve estar entre ${LIMITS.weightMin} e ${LIMITS.weightMax} kg.`;
  }
  return null;
}

export function validateHeight(height: number | null): string | null {
  if (height == null || Number.isNaN(height)) return "Informe a altura.";
  if (height < LIMITS.heightMin || height > LIMITS.heightMax) {
    return `A altura deve estar entre ${LIMITS.heightMin} e ${LIMITS.heightMax} cm.`;
  }
  return null;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateEmail(email: string): string | null {
  if (!email.trim()) return "Informe seu melhor e-mail.";
  if (!EMAIL_RE.test(email.trim())) return "Digite um e-mail válido.";
  return null;
}

/**
 * Validate a birth date built from day/month/year selects. Returns an error
 * message or null. Guards against impossible dates (e.g. 31/02) and future
 * dates, and yields the normalized ISO string via the out-param.
 */
export function validateBirthDate(
  day: string,
  month: string,
  year: string
): string | null {
  if (!day || !month || !year) return "Selecione a data de nascimento completa.";
  const d = Number(day);
  const m = Number(month);
  const y = Number(year);
  const date = new Date(y, m - 1, d);
  const valid =
    date.getFullYear() === y &&
    date.getMonth() === m - 1 &&
    date.getDate() === d;
  if (!valid) return "Data de nascimento inválida.";
  if (date.getTime() > Date.now()) return "A data não pode estar no futuro.";
  return null;
}

/** Build the ISO "YYYY-MM-DD" string from day/month/year. */
export function toIsoDate(day: string, month: string, year: string): string {
  const pad = (n: string) => n.padStart(2, "0");
  return `${year}-${pad(month)}-${pad(day)}`;
}

/** Format an ISO date as the "DD-MM-YYYY" shown on the card. */
export function formatCardDate(iso: string | null): string | null {
  if (!iso) return null;
  const [y, m, d] = iso.split("-");
  if (!y || !m || !d) return null;
  return `${d}-${m}-${y}`;
}

/** Validate the full payload (server-side guard for /api/figurinhas). */
export function validateCreatePayload(input: {
  childName?: unknown;
  club?: unknown;
  weightKg?: unknown;
  heightCm?: unknown;
}): FieldErrors {
  const errors: FieldErrors = {};
  const nameErr = validateName(String(input.childName ?? ""));
  if (nameErr) errors.childName = nameErr;

  // club / weight / height are optional at create time but validated when present
  if (input.club != null && String(input.club).trim()) {
    const clubErr = validateClub(String(input.club));
    if (clubErr) errors.club = clubErr;
  }
  if (input.weightKg != null) {
    const w = Number(input.weightKg);
    const wErr = validateWeight(w);
    if (wErr) errors.weightKg = wErr;
  }
  if (input.heightCm != null) {
    const h = Number(input.heightCm);
    const hErr = validateHeight(h);
    if (hErr) errors.heightCm = hErr;
  }
  return errors;
}
