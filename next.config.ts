import type { NextConfig } from "next";

// Microsoft Teams may show the app as a tab; no other site may frame it.
const SECURITY_HEADERS = [
  { key: 'Content-Security-Policy', value: "frame-ancestors 'self' https://teams.microsoft.com https://*.teams.microsoft.com https://*.cloud.microsoft" },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
]

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // No page uses next/image, so its optimizer endpoint stays off.
  images: { unoptimized: true },
  // Vehicle photos, 3D models and the walkthrough video rarely change: keep them in the browser for an hour, then refresh behind the scenes.
  async headers() {
    const headers = [{ key: 'Cache-Control', value: 'public, max-age=3600, stale-while-revalidate=86400' }]
    return [{ source: '/:path*', headers: SECURITY_HEADERS }, ...['/models/:path*', '/images/vehicles/:path*', '/video/:path*'].map(source => ({ source, headers }))]
  },
};

export default nextConfig;
