"use client";

import Button from "./Button";

interface ConfirmDataCardProps {
  childName: string;
  club: string;
  weightKg: number | null;
  heightCm: number | null;
  /** Display date "DD-MM-YYYY". */
  birthDate: string | null;
  email: string;
  photoUrl: string | null;
  onConfirm: () => void;
  onEdit: () => void;
  loading?: boolean;
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 py-2">
      <span className="font-display text-sm uppercase tracking-wide text-copa-blue">
        {label}
      </span>
      <span className="text-right font-bold text-copa-ink">{value || "—"}</span>
    </div>
  );
}

/**
 * Step 4 — confirmation card body. Rendered inside <StepLayout> (which supplies
 * the progress header, white card and step dots).
 */
export default function ConfirmDataCard({
  childName,
  club,
  weightKg,
  heightCm,
  birthDate,
  email,
  photoUrl,
  onConfirm,
  onEdit,
  loading = false,
}: ConfirmDataCardProps) {
  return (
    <div>
      <div className="mb-2 flex justify-center text-5xl">⚠️</div>
      <h1 className="heading-display text-center text-3xl">Confira seus dados</h1>
      <p className="mt-2 text-center text-base text-copa-muted">
        A figurinha será gerada em breve. Revise os dados abaixo com atenção.
      </p>
      <p className="mt-3 text-center text-base font-extrabold text-copa-blue">
        Não fazemos alterações após a aprovação e pagamento.
      </p>

      {/* face thumbnail + hint */}
      <div className="mt-5 flex items-center gap-4">
        <div className="h-20 w-20 shrink-0 overflow-hidden rounded-full border-4 border-copa-blue bg-gray-100">
          {photoUrl ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={photoUrl}
              alt={childName}
              className="h-full w-full object-cover"
            />
          ) : null}
        </div>
        <p className="font-display text-sm uppercase leading-tight tracking-wide text-copa-ink">
          Verifique se o rosto está próximo
        </p>
      </div>

      {/* summary box */}
      <div className="mt-5 divide-y divide-gray-200 rounded-2xl bg-gray-100 px-5 py-2">
        <SummaryRow label="Nome" value={childName} />
        <SummaryRow label="Nascimento" value={birthDate ?? ""} />
        <SummaryRow
          label="Peso"
          value={weightKg != null ? `${weightKg} kg` : ""}
        />
        <SummaryRow
          label="Altura"
          value={heightCm != null ? `${heightCm} cm` : ""}
        />
        <SummaryRow label="Clube" value={club} />
        <SummaryRow label="E-mail" value={email} />
      </div>

      <div className="mt-6 space-y-3">
        <Button onClick={onConfirm} loading={loading}>
          Entendi, gerar figurinha ⚽
        </Button>
        <Button variant="secondary" onClick={onEdit} disabled={loading}>
          Corrigir dados
        </Button>
      </div>
    </div>
  );
}
