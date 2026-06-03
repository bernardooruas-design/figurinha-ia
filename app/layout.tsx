import type { Metadata, Viewport } from "next";
import { Anton, Nunito } from "next/font/google";
import "./globals.css";

// Blocky sports-style display font (Bebas/Anton family feeling)
const display = Anton({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-display",
  display: "swap",
});

// Rounded, friendly body font
const body = Nunito({
  subsets: ["latin"],
  weight: ["400", "600", "700", "800"],
  variable: "--font-body",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Figurinha da Copa 2026 — Transforme seu filho em craque",
  description:
    "Crie uma figurinha personalizada da Copa do Mundo com o nome, a foto e o estilo do seu pequeno craque.",
};

export const viewport: Viewport = {
  themeColor: "#FFD500",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR" className={`${display.variable} ${body.variable}`}>
      <body>{children}</body>
    </html>
  );
}
