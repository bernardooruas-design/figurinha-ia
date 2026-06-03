"use client";

import { useRef, type ReactNode } from "react";
import { ACCEPTED_IMAGE_TYPES } from "@/lib/imageValidation";

interface UploadPhotoBoxProps {
  icon: ReactNode;
  label: ReactNode;
  onFileSelect: (file: File) => void;
  /** When true, opens the device camera on mobile. */
  camera?: boolean;
  disabled?: boolean;
}

/**
 * Dashed-border tappable box that opens the file picker (or camera).
 * Used twice on Step 1: "Enviar foto do rosto" and "Câmera".
 */
export default function UploadPhotoBox({
  icon,
  label,
  onFileSelect,
  camera = false,
  disabled = false,
}: UploadPhotoBoxProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) onFileSelect(file);
    // Reset so selecting the same file again re-triggers change.
    e.target.value = "";
  }

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => inputRef.current?.click()}
      className="flex aspect-square w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-gray-300 bg-gray-50/60 p-3 text-center transition-colors hover:border-copa-blue hover:bg-copa-blue/5 disabled:opacity-50"
    >
      <span className="text-4xl leading-none">{icon}</span>
      <span className="text-sm font-bold leading-tight text-copa-ink">
        {label}
      </span>
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED_IMAGE_TYPES.join(",")}
        capture={camera ? "user" : undefined}
        onChange={handleChange}
        className="hidden"
      />
    </button>
  );
}
