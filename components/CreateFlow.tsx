"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import StepLayout from "./StepLayout";
import Input from "./Input";
import Select from "./Select";
import Button from "./Button";
import Modal from "./Modal";
import UploadPhotoBox from "./UploadPhotoBox";
import LoadingCard from "./LoadingCard";
import ConfirmDataCard from "./ConfirmDataCard";
import GeneratingCard from "./GeneratingCard";
import FinalResult from "./FinalResult";
import { BRAZILIAN_CLUBS } from "@/lib/clubs";
import { validateImage } from "@/lib/imageValidation";
import {
  validateName,
  validateClub,
  validateWeight,
  validateHeight,
  validateEmail,
  validateBirthDate,
  toIsoDate,
  formatCardDate,
} from "@/lib/validation";
import { sleep } from "@/lib/utils";
import type { GenerationResult } from "@/types/figurinha";

type Phase =
  | "step1" // nome + foto
  | "loading" // carregando foto
  | "step2" // data de nascimento + e-mail
  | "step3" // clube e dados
  | "confirm"
  | "generating"
  | "final";

const GIPHY_URL =
  "https://media4.giphy.com/media/v1.Y2lkPTc5MGI3NjExNjM0bHRyeHlscG1rM3I3M201d25xenFhbjV1bHlvZ3lsaGdhZ3B0OCZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9Zw/WxDZ77xhPXf3i/giphy.gif";

const MONTHS = [
  "Jan", "Fev", "Mar", "Abr", "Mai", "Jun",
  "Jul", "Ago", "Set", "Out", "Nov", "Dez",
];

/**
 * Minimum time the "GERANDO SUA FIGURINHA" screen stays up, so the promo video
 * has time to play even when the backend finishes much sooner (mock mode is
 * near-instant). 26s ≈ a meaningful watch of the ~36s clip.
 */
const MIN_GENERATING_MS = 26_000;

export default function CreateFlow() {
  const [phase, setPhase] = useState<Phase>("step1");

  // form state
  const [childName, setChildName] = useState("");
  const [birthDay, setBirthDay] = useState("");
  const [birthMonth, setBirthMonth] = useState("");
  const [birthYear, setBirthYear] = useState("");
  const [email, setEmail] = useState("");
  const [club, setClub] = useState("");
  const [weightKg, setWeightKg] = useState<string>("");
  const [heightCm, setHeightCm] = useState<string>("");
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);

  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [showPhotoModal, setShowPhotoModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // results
  const [figurinhaId, setFigurinhaId] = useState<string | null>(null);
  const [previewCardUrl, setPreviewCardUrl] = useState<string | null>(null);

  // progress (loading + generating)
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [genProgress, setGenProgress] = useState(0);
  const [genSeconds, setGenSeconds] = useState(0);

  // refs for async upload coordination
  const fileInputRef = useRef<HTMLInputElement>(null);
  const pendingUrlRef = useRef<string | null>(null);
  const uploadErrRef = useRef<string | null>(null);

  // dropdown options
  const dayOptions = useMemo(
    () => Array.from({ length: 31 }, (_, i) => ({ value: String(i + 1), label: String(i + 1) })),
    []
  );
  const monthOptions = useMemo(
    () => MONTHS.map((m, i) => ({ value: String(i + 1), label: m })),
    []
  );
  const yearOptions = useMemo(() => {
    const current = new Date().getFullYear();
    return Array.from({ length: 22 }, (_, i) => {
      const y = current - i;
      return { value: String(y), label: String(y) };
    });
  }, []);

  // derived birth date
  const birthIso =
    birthDay && birthMonth && birthYear
      ? toIsoDate(birthDay, birthMonth, birthYear)
      : null;
  const birthDisplay = formatCardDate(birthIso);

  // ── Photo upload (runs in the background on select) ─────────────────────────
  function handleFile(file: File) {
    const v = validateImage({ type: file.type, size: file.size });
    if (!v.ok) {
      setErrors((e) => ({ ...e, photo: v.message }));
      return;
    }
    setErrors((e) => ({ ...e, photo: undefined }));
    pendingUrlRef.current = null;
    uploadErrRef.current = null;
    setPhotoUrl(null);
    setPhotoPreview(URL.createObjectURL(file));
    void uploadPhoto(file);
  }

  async function uploadPhoto(file: File) {
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Falha ao enviar a foto.");
      pendingUrlRef.current = data.url as string;
      setPhotoUrl(data.url as string);
    } catch (err) {
      uploadErrRef.current = (err as Error).message;
      setErrors((e) => ({ ...e, photo: uploadErrRef.current ?? "Erro no upload." }));
      setPhotoPreview(null);
      setPhotoUrl(null);
    }
  }

  // ── Step 1 → "carregando foto" → Step 2 ─────────────────────────────────────
  function handleStep1Next() {
    const nameErr = validateName(childName);
    const photoErr = photoPreview ? null : "Envie uma foto do rosto do craque.";
    setErrors((e) => ({
      ...e,
      childName: nameErr ?? undefined,
      photo: photoErr ?? undefined,
    }));
    if (nameErr || photoErr) return;
    setPhase("loading");
  }

  // Loading bar; holds near the end until the background upload resolves,
  // then advances to Step 2.
  useEffect(() => {
    if (phase !== "loading") return;
    setLoadingProgress(0);
    const start = Date.now();
    const id = setInterval(() => {
      const elapsed = Date.now() - start;
      const target = Math.min(99, Math.round((elapsed / 2500) * 100));
      setLoadingProgress((prev) => Math.max(prev, target));

      if (uploadErrRef.current) {
        clearInterval(id);
        setPhase("step1"); // error already surfaced on Step 1
        return;
      }
      if (elapsed >= 2500 && pendingUrlRef.current) {
        clearInterval(id);
        setLoadingProgress(100);
        window.setTimeout(() => setPhase("step2"), 350);
      }
    }, 80);
    return () => clearInterval(id);
  }, [phase]);

  // ── Step 2 (nascimento + e-mail) → Step 3 ───────────────────────────────────
  function handleStep2Next() {
    const birthErr = validateBirthDate(birthDay, birthMonth, birthYear);
    const emailErr = validateEmail(email);
    setErrors((e) => ({
      ...e,
      birthDate: birthErr ?? undefined,
      email: emailErr ?? undefined,
    }));
    if (birthErr || emailErr) return;
    setPhase("step3");
  }

  // ── Step 3 (clube e dados) → Confirm ────────────────────────────────────────
  function handleStep3Next() {
    const w = weightKg === "" ? null : Number(weightKg);
    const h = heightCm === "" ? null : Number(heightCm);
    const clubErr = validateClub(club);
    const weightErr = validateWeight(w);
    const heightErr = validateHeight(h);
    setErrors((e) => ({
      ...e,
      club: clubErr ?? undefined,
      weightKg: weightErr ?? undefined,
      heightCm: heightErr ?? undefined,
    }));
    if (clubErr || weightErr || heightErr) return;
    setPhase("confirm");
  }

  // ── Confirm → Generate → Final ──────────────────────────────────────────────
  async function handleConfirm() {
    try {
      setSubmitting(true);

      const createRes = await fetch("/api/figurinhas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          childName,
          club,
          weightKg: Number(weightKg),
          heightCm: Number(heightCm),
          birthDate: birthIso,
          email,
          originalPhotoUrl: photoUrl,
        }),
      });
      const created = await createRes.json();
      if (!createRes.ok) throw new Error(created.error || "Falha ao salvar.");

      const id = created.id as string;
      setFigurinhaId(id);
      setPhase("generating");
      const genStart = Date.now();

      const genRes = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ figurinhaId: id }),
      });
      const result: GenerationResult & { error?: string } = await genRes.json();
      if (!genRes.ok) throw new Error(result.error || "Falha ao gerar.");

      setPreviewCardUrl(result.previewCardUrl);

      // Hold the generating screen (and the video) for at least MIN_GENERATING_MS,
      // even if the API resolved much sooner.
      const elapsed = Date.now() - genStart;
      if (elapsed < MIN_GENERATING_MS) {
        await sleep(MIN_GENERATING_MS - elapsed);
      }

      setGenProgress(100);
      await sleep(500);
      setPhase("final");
    } catch (err) {
      alert(
        (err as Error).message ||
          "Não foi possível gerar a figurinha. Tente novamente."
      );
      setPhase("confirm");
    } finally {
      setSubmitting(false);
    }
  }

  useEffect(() => {
    if (phase !== "generating") return;
    setGenProgress(0);
    setGenSeconds(0);
    const start = Date.now();
    const id = setInterval(() => {
      const elapsed = Date.now() - start;
      setGenSeconds(Math.floor(elapsed / 1000));
      // Ramp toward ~95% across the minimum on-screen time; the final jump to
      // 100% happens once generation is done and the 26s hold has elapsed.
      const target = Math.round((elapsed / MIN_GENERATING_MS) * 100);
      setGenProgress((prev) =>
        prev >= 100 ? prev : Math.min(95, Math.max(prev, target))
      );
    }, 200);
    return () => clearInterval(id);
  }, [phase]);

  function resetFlow() {
    setPhase("step1");
    setChildName("");
    setBirthDay("");
    setBirthMonth("");
    setBirthYear("");
    setEmail("");
    setClub("");
    setWeightKg("");
    setHeightCm("");
    setPhotoPreview(null);
    setPhotoUrl(null);
    setErrors({});
    setFigurinhaId(null);
    setPreviewCardUrl(null);
    pendingUrlRef.current = null;
    uploadErrRef.current = null;
  }

  function handlePay() {
    alert("Pagamento será integrado em breve.");
  }

  const numWeight = weightKg === "" ? null : Number(weightKg);
  const numHeight = heightCm === "" ? null : Number(heightCm);

  // ── Render ───────────────────────────────────────────────────────────────────
  if (phase === "loading") {
    return (
      <LoadingCard
        imageSrc={GIPHY_URL}
        imageAlt="Carregando foto"
        funnyText="Esse tem cara de jogador caro hein 😎"
        progress={loadingProgress}
      />
    );
  }

  if (phase === "generating") {
    return <GeneratingCard progress={genProgress} seconds={genSeconds} />;
  }

  if (phase === "final") {
    return (
      <FinalResult
        childName={childName}
        club={club}
        weightKg={numWeight}
        heightCm={numHeight}
        birthDate={birthDisplay}
        photoUrl={photoUrl}
        previewCardUrl={previewCardUrl}
        onPay={handlePay}
        onCreateAnother={resetFlow}
      />
    );
  }

  if (phase === "confirm") {
    return (
      <StepLayout step={4} total={4} percent={100} dots={4} activeDot={3}>
        <ConfirmDataCard
          childName={childName}
          club={club}
          weightKg={numWeight}
          heightCm={numHeight}
          birthDate={birthDisplay}
          email={email}
          photoUrl={photoUrl}
          onConfirm={handleConfirm}
          onEdit={() => setPhase("step3")}
          loading={submitting}
        />
      </StepLayout>
    );
  }

  // Step 3 — clube e dados
  if (phase === "step3") {
    return (
      <StepLayout
        step={3}
        total={4}
        percent={75}
        dots={4}
        activeDot={2}
        icon={<span>⭐</span>}
        title="Clube e dados"
        subtitle="O clube do coração e os dados pra figurinha"
      >
        <div className="space-y-5">
          <div>
            <Input
              label="Clube do coração"
              list="clubs-list"
              placeholder="Digite o nome do clube..."
              value={club}
              onChange={(e) => setClub(e.target.value)}
              error={errors.club}
            />
            <datalist id="clubs-list">
              {BRAZILIAN_CLUBS.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Peso (kg)"
              type="number"
              inputMode="numeric"
              min={5}
              max={120}
              placeholder="ex: 25"
              value={weightKg}
              onChange={(e) => setWeightKg(e.target.value)}
              error={errors.weightKg}
            />
            <Input
              label="Altura (cm)"
              type="number"
              inputMode="numeric"
              min={40}
              max={220}
              placeholder="ex: 120"
              value={heightCm}
              onChange={(e) => setHeightCm(e.target.value)}
              error={errors.heightCm}
            />
          </div>

          <div className="grid grid-cols-2 gap-4 pt-2">
            <Button variant="secondary" onClick={() => setPhase("step2")}>
              Voltar
            </Button>
            <Button onClick={handleStep3Next}>Próximo →</Button>
          </div>
        </div>
      </StepLayout>
    );
  }

  // Step 2 — data de nascimento + e-mail
  if (phase === "step2") {
    return (
      <StepLayout
        step={2}
        total={4}
        percent={50}
        dots={4}
        activeDot={1}
        icon={<span>🎂</span>}
        title="Data de nascimento"
        subtitle="Pra calcular a idade na figurinha"
      >
        <div className="space-y-5">
          <div>
            <div className="grid grid-cols-3 gap-3">
              <Select
                label="Dia"
                options={dayOptions}
                value={birthDay}
                onChange={(e) => setBirthDay(e.target.value)}
              />
              <Select
                label="Mês"
                options={monthOptions}
                value={birthMonth}
                onChange={(e) => setBirthMonth(e.target.value)}
              />
              <Select
                label="Ano"
                options={yearOptions}
                value={birthYear}
                onChange={(e) => setBirthYear(e.target.value)}
              />
            </div>
            {errors.birthDate && (
              <p className="mt-1.5 text-sm font-semibold text-red-500">
                {errors.birthDate}
              </p>
            )}
          </div>

          <Input
            label="Seu melhor e-mail"
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="exemplo@email.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={errors.email}
          />

          <div className="grid grid-cols-2 gap-4 pt-2">
            <Button variant="secondary" onClick={() => setPhase("step1")}>
              Voltar
            </Button>
            <Button onClick={handleStep2Next}>Próximo →</Button>
          </div>
        </div>
      </StepLayout>
    );
  }

  // Step 1 — nome + foto
  return (
    <>
      <StepLayout
        step={1}
        total={4}
        percent={25}
        dots={4}
        activeDot={0}
        icon={<span>🖌️</span>}
        title="Qual o nome do craque?"
        subtitle="O nome que vai aparecer na figurinha"
      >
        <div className="space-y-6">
          <Input
            placeholder="Nome e sobrenome"
            value={childName}
            onChange={(e) => setChildName(e.target.value)}
            error={errors.childName}
            autoComplete="name"
          />

          <div>
            <p className="mb-2 font-display text-sm uppercase tracking-wide text-copa-blue">
              Foto do craque
            </p>

            {photoPreview ? (
              // Inline preview — tap to swap the photo.
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full rounded-2xl border-2 border-copa-blue bg-white p-6 transition-colors hover:bg-copa-blue/5"
              >
                <div className="mx-auto h-28 w-28 overflow-hidden rounded-full border-4 border-copa-blue">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={photoPreview}
                    alt="Foto do craque"
                    className="h-full w-full object-cover"
                  />
                </div>
                <p className="mt-3 text-center font-display uppercase tracking-wide text-copa-blue">
                  Toque para trocar a foto
                </p>
              </button>
            ) : (
              <div className="grid grid-cols-2 gap-4">
                {/* Tapping "rosto" first shows the guidance modal. */}
                <button
                  type="button"
                  onClick={() => setShowPhotoModal(true)}
                  className="flex aspect-square w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-gray-300 bg-gray-50/60 p-3 text-center transition-colors hover:border-copa-blue hover:bg-copa-blue/5"
                >
                  <span className="text-4xl leading-none">🖼️</span>
                  <span className="text-sm font-bold leading-tight text-copa-ink">
                    Enviar foto DO ROSTO, não de corpo
                  </span>
                </button>

                <UploadPhotoBox
                  icon={<span>📷</span>}
                  label="Câmera"
                  camera
                  onFileSelect={handleFile}
                />
              </div>
            )}

            {errors.photo && (
              <p className="mt-2 text-sm font-semibold text-red-500">
                {errors.photo}
              </p>
            )}

            <p className="mt-3 text-xs leading-snug text-copa-muted">
              🔒 Use uma foto enviada com autorização do responsável.
            </p>
          </div>

          <Button onClick={handleStep1Next}>Próximo →</Button>
        </div>
      </StepLayout>

      {/* Hidden input opened by the modal's "ENTENDI" button and "trocar foto". */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleFile(file);
          e.target.value = "";
        }}
      />

      {/* Photo guidance modal (AVISO) */}
      <Modal open={showPhotoModal} onClose={() => setShowPhotoModal(false)}>
        <h2 className="heading-display text-center text-2xl">Aviso</h2>
        <div className="mx-auto mt-4 overflow-hidden rounded-xl border-4 border-copa-blue">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/assets/modal-face.png"
            alt="Exemplo de foto correta: somente o rosto da criança"
            className="block w-full"
          />
        </div>
        <p className="mt-4 text-center text-base text-copa-ink">
          A foto precisa ser <strong>somente da pessoa</strong>, sem outras
          pessoas no enquadramento.
        </p>
        <div className="mt-5">
          <Button
            onClick={() => {
              setShowPhotoModal(false);
              fileInputRef.current?.click();
            }}
          >
            Entendi
          </Button>
        </div>
      </Modal>
    </>
  );
}
