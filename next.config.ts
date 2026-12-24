import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";
const supabase = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL || "https://placeholder.supabase.co").origin;

// Next.js вставляет в страницу свои скрипты и стили, без 'unsafe-inline' понадобился бы
// nonce, а с ним пропали бы готовые статические страницы.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://*.supabase.co https://lh3.googleusercontent.com",
  "media-src 'self' blob:",
  // Конфетти рисует фоновый поток из blob-адреса.
  "worker-src 'self' blob:",
  `connect-src 'self' ${supabase} ${supabase.replace(/^http/, "ws")}${isDev ? " ws:" : ""}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "*.supabase.co" },
      { protocol: "https", hostname: "lh3.googleusercontent.com" },
    ],
  },
  // Старые адреса страниц, которые объединены с другими.
  async redirects() {
    return [
      { source: "/settings",               destination: "/profile",                   permanent: true },
      { source: "/grammar-exercises",      destination: "/grammar?tab=practice",      permanent: true },
      { source: "/writing-templates",      destination: "/writing?tab=templates",     permanent: true },
      { source: "/pronunciation-practice", destination: "/pronunciation?tab=phrases", permanent: true },
      { source: "/weekly-summary",         destination: "/progress?tab=week",         permanent: true },
      { source: "/lessons/:id",            destination: "/lessons?open=:id",          permanent: true },
    ];
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "X-Frame-Options",        value: "DENY" },
          { key: "X-Content-Type-Options",  value: "nosniff" },
          { key: "Referrer-Policy",         value: "origin-when-cross-origin" },
          { key: "X-XSS-Protection",        value: "1; mode=block" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(self), geolocation=()",
          },
        ],
      },
      {
        source: "/sw.js",
        headers: [
          { key: "Cache-Control",           value: "no-cache, no-store, must-revalidate" },
          { key: "Content-Type",            value: "application/javascript; charset=utf-8" },
        ],
      },
    ];
  },
};

export default nextConfig;
