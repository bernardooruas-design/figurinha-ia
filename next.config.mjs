/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Allow building to an alternate dir (e.g. when a `next dev` server is
  // already using .next) via NEXT_DIST_DIR. Defaults to the standard .next.
  ...(process.env.NEXT_DIST_DIR ? { distDir: process.env.NEXT_DIST_DIR } : {}),
  images: {
    // Supabase storage public URLs + giphy preview used in the loading screen.
    remotePatterns: [
      { protocol: "https", hostname: "*.supabase.co" },
      { protocol: "https", hostname: "media4.giphy.com" },
      { protocol: "https", hostname: "media.giphy.com" },
    ],
  },
  // Sharp is a server-only native dep; keep it external from the bundle.
  experimental: {
    serverComponentsExternalPackages: ["sharp"],
    // Ensure the GPT-Image-2 card template ships with the /api/generate
    // serverless function on Vercel (it's read from disk at runtime).
    outputFileTracingIncludes: {
      "/api/generate": ["./template/**"],
    },
  },
};

export default nextConfig;
