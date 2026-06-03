import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        copa: {
          yellow: "#FFD500",
          "yellow-soft": "#FFDE2E",
          blue: "#213F99",
          "blue-dark": "#1A3380",
          "blue-light": "#2E52C4",
          ink: "#111111",
          muted: "#6B7280",
          card: "#FFFFFF",
          success: "#00A651",
          track: "#E5E7EB",
        },
      },
      fontFamily: {
        // Bound to the next/font CSS variables defined in app/layout.tsx
        display: ["var(--font-display)", "Impact", "sans-serif"],
        body: ["var(--font-body)", "system-ui", "sans-serif"],
      },
      borderRadius: {
        card: "24px",
      },
      boxShadow: {
        card: "0 18px 40px -12px rgba(17, 17, 17, 0.18)",
        button: "0 10px 20px -6px rgba(33, 63, 153, 0.55)",
        "button-press": "0 4px 10px -4px rgba(33, 63, 153, 0.55)",
      },
      maxWidth: {
        app: "420px",
      },
      keyframes: {
        "fade-in": {
          "0%": { opacity: "0", transform: "translateY(8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "pop-in": {
          "0%": { opacity: "0", transform: "scale(0.92)" },
          "100%": { opacity: "1", transform: "scale(1)" },
        },
      },
      animation: {
        "fade-in": "fade-in 0.35s ease-out both",
        "pop-in": "pop-in 0.3s ease-out both",
      },
    },
  },
  plugins: [],
};

export default config;
