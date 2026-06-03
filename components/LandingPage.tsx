import Link from "next/link";
import Image from "next/image";

/** Intrinsic size of the card artwork in /public/assets/cards. */
const CARD_W = 1200;
const CARD_H = 1789;

/** Three real sample figurinhas fanned out as the landing hero. */
function CardStack() {
  return (
    <div className="relative mx-auto h-72 w-72">
      <div className="absolute left-0 top-12 w-32 -rotate-[14deg] drop-shadow-xl">
        <Image
          src="/assets/cards/arthur.webp"
          alt="Figurinha de exemplo: Arthur"
          width={CARD_W}
          height={CARD_H}
          className="h-auto w-full rounded-xl ring-1 ring-black/5"
        />
      </div>
      <div className="absolute right-0 top-12 w-32 rotate-[14deg] drop-shadow-xl">
        <Image
          src="/assets/cards/helena.webp"
          alt="Figurinha de exemplo: Helena"
          width={CARD_W}
          height={CARD_H}
          className="h-auto w-full rounded-xl ring-1 ring-black/5"
        />
      </div>
      <div className="absolute left-1/2 top-0 z-10 w-40 -translate-x-1/2 drop-shadow-2xl">
        <Image
          src="/assets/cards/miguel.webp"
          alt="Figurinha de exemplo: Miguel"
          width={CARD_W}
          height={CARD_H}
          className="h-auto w-full rounded-xl ring-1 ring-black/5"
          priority
        />
      </div>
    </div>
  );
}

/** Landing page (route `/`). Recreates the first reference screenshot. */
export default function LandingPage() {
  return (
    <main className="app-shell items-center text-center">
      <h1 className="heading-display mt-8 text-4xl leading-[1.05] text-copa-blue sm:text-5xl">
        Transforme seu filho em uma figurinha personalizada da Copa do Mundo
      </h1>

      <div className="mt-8">
        <CardStack />
      </div>

      <p className="mt-8 max-w-sm text-base text-copa-ink/85">
        Responda algumas perguntas rápidas e veja como criar uma figurinha
        exclusiva, com o nome, foto e estilo do seu pequeno craque.
      </p>

      <Link
        href="/criar"
        className="mt-7 inline-flex w-full max-w-sm items-center justify-center rounded-2xl bg-copa-blue px-6 py-5 font-display text-2xl uppercase tracking-widest text-white shadow-button transition-all duration-150 hover:bg-copa-blue-dark active:translate-y-[2px]"
      >
        Iniciar
      </Link>

      {/* flags row */}
      <div className="mt-6 flex items-center justify-center gap-3 text-2xl">
        <span>🇧🇷</span>
        <span>🇦🇷</span>
        <span>🇫🇷</span>
        <span>🇩🇪</span>
        <span>🇪🇸</span>
      </div>

      <p className="mb-10 mt-4 font-display text-lg tracking-wide text-copa-blue">
        +2.500 figurinhas já criadas!
      </p>
    </main>
  );
}
