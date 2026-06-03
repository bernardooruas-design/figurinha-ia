"use client";

import Button from "./Button";
import StickerPreview from "./StickerPreview";
import TestimonialCarousel from "./TestimonialCarousel";

/** Price for the digital figurinha (display string matches the reference). */
const PRICE_LABEL = "R$12,90";

/** Testimonial screenshots shipped in /public/assets/testimonials. */
const TESTIMONIALS = [
  "fig01.png",
  "fig02.png",
  "fig03.png",
  "fig04.png",
  "fig05.png",
  "fig06.png",
  "fig07.png",
  "fig08.png",
  "fig09.png",
].map((file) => `/assets/testimonials/${file}`);

interface FinalResultProps {
  childName: string;
  club: string;
  weightKg: number | null;
  heightCm: number | null;
  /** Display date "DD-MM-YYYY". */
  birthDate: string | null;
  photoUrl: string | null;
  /** Server-composed preview PNG (already watermarked). */
  previewCardUrl: string | null;
  onPay: () => void;
  onCreateAnother: () => void;
}

/**
 * Final result / payment screen. Shows the watermarked preview, the offer and
 * the CTA (payment is mocked for the MVP), plus social-proof testimonials.
 */
export default function FinalResult({
  childName,
  club,
  weightKg,
  heightCm,
  birthDate,
  photoUrl,
  previewCardUrl,
  onPay,
  onCreateAnother,
}: FinalResultProps) {
  return (
    <main className="app-shell">
      <div className="flex flex-col items-center py-6">
        {/* card preview (watermarked) */}
        <div className="w-56">
          {previewCardUrl ? (
            <div className="overflow-hidden rounded-2xl shadow-card">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={previewCardUrl}
                alt="Prévia da figurinha"
                className="block w-full"
              />
            </div>
          ) : (
            <StickerPreview
              name={childName}
              club={club}
              heightCm={heightCm}
              weightKg={weightKg}
              birthDate={birthDate}
              photoUrl={photoUrl}
              watermark
            />
          )}
        </div>

        <h1 className="heading-display mt-6 text-5xl text-copa-blue">Goooll!</h1>
        <p className="mt-1 text-center text-lg font-extrabold text-copa-ink">
          Sua figurinha está pronta!
        </p>
        <p className="mt-3 max-w-xs text-center text-base text-copa-ink/80">
          Receba o arquivo digital para impressão e participe do sorteio.{" "}
          <strong>Leia o regulamento em seu e-mail.</strong>
        </p>

        <p className="heading-display mt-5 text-5xl text-copa-blue">
          {PRICE_LABEL}
        </p>

        <div className="mt-5 w-full space-y-3">
          <Button onClick={onPay}>Receber minha figurinha</Button>
          <p className="text-center text-sm font-extrabold text-copa-success">
            ✅ Acesso liberado na hora
          </p>
          <p className="text-center text-sm text-copa-ink/70">
            É só voltar aqui em <strong>Minha Área</strong> após o pagamento.
          </p>
          <Button variant="secondary" onClick={onCreateAnother}>
            Criar outra figurinha
          </Button>
        </div>

        {/* testimonials */}
        <section className="mt-10 w-full">
          <h2 className="heading-display mb-4 text-center text-2xl text-copa-blue">
            Depoimento de clientes:
          </h2>
          <TestimonialCarousel items={TESTIMONIALS} />
        </section>
      </div>
    </main>
  );
}
