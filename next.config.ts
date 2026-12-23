import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Vehicle photos and 3D models rarely change: keep them in the browser for an hour, then refresh behind the scenes.
  async headers() {
    const headers = [{ key: 'Cache-Control', value: 'public, max-age=3600, stale-while-revalidate=86400' }]
    return ['/models/:path*', '/images/vehicles/:path*'].map(source => ({ source, headers }))
  },
};

export default nextConfig;
