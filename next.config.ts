import type { NextConfig } from "next";

const isProd = process.env.NODE_ENV === "production";

if (isProd && !process.env.NEXT_PUBLIC_SITE_URL && !process.env.VERCEL_PROJECT_PRODUCTION_URL) {
  console.warn(
    "[webly] NEXT_PUBLIC_SITE_URL is not set. This build uses http://localhost:3000 for canonical/OG URLs and is " +
      "therefore marked noindex with an empty sitemap. Set NEXT_PUBLIC_SITE_URL to the real domain before going live.",
  );
}

/**
 * Content Security Policy (production only; dev needs eval + the HMR websocket).
 * - Everything is first-party: no CDNs, fonts are self-hosted by next/font,
 *   3D textures are generated in-browser (data:/blob:), GLBs load from /public.
 * - 'unsafe-inline' for scripts is required by Next's inline bootstrap scripts
 *   unless every page switches to nonce-based CSP (which forces dynamic
 *   rendering). If you add Google Tag Manager or another analytics tag, add
 *   its domains to script-src / connect-src / img-src here.
 */
/** Object storage for portfolio media (optional; see src/lib/server/storage.ts). */
const origin = (v?: string) => {
  try {
    return v ? new URL(v).origin : null;
  } catch {
    return null;
  }
};
const mediaOrigin = origin(process.env.STORAGE_PUBLIC_URL);
const uploadOrigin = origin(process.env.STORAGE_ENDPOINT);
const uploadHost = uploadOrigin && process.env.STORAGE_BUCKET ? [uploadOrigin, uploadOrigin.replace("://", `://${process.env.STORAGE_BUCKET}.`)] : [];

const csp = [
  "default-src 'self'",
  // 'wasm-unsafe-eval' lets the Meshopt decoder (WebAssembly) compile for the GLB models. It does NOT allow eval().
  "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'",
  "style-src 'self' 'unsafe-inline'",
  ["img-src 'self' data: blob:", mediaOrigin].filter(Boolean).join(" "),
  "font-src 'self' data:",
  // blob: is needed because GLTFLoader fetches textures embedded in a GLB through blob: URLs.
  ["connect-src 'self' blob:", ...uploadHost].join(" "),
  ["media-src 'self' blob:", mediaOrigin].filter(Boolean).join(" "),
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "upgrade-insecure-requests",
].join("; ");

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
  // Only honoured over HTTPS; harmless on localhost.
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  ...(isProd ? [{ key: "Content-Security-Policy", value: csp }] : []),
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  // Off on purpose (B6-T02). With it on, Next serves the app shell instantly (HTTP 200) for a /work/<slug> that was not listed at
  // build time and streams the page afterwards, so an unknown or held project slug answered 200 on its first request and 404 only
  // on later ones. Off, the first request waits for the render and returns a real 404 (noindex is unchanged). Measured
  // before and after in docs/B6_IMPLEMENTATION_REPORT.md.
  partialPrefetching: false,
  poweredByHeader: false,
  images: {
    remotePatterns: mediaOrigin ? [{ protocol: "https", hostname: new URL(mediaOrigin).hostname }] : [],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
