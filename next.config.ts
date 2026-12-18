import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  // Accès téléphone / LAN en `next dev` (sinon pastille rouge « Issues »).
  allowedDevOrigins: [
    "127.0.0.1",
    "localhost",
    "192.168.*.*",
    "10.*.*.*",
    "172.*.*.*",
  ],
  experimental: {
    authInterrupts: true,
    optimizePackageImports: ["lucide-react", "date-fns", "radix-ui"],
    serverActions: {
      bodySizeLimit: "2mb",
    },
  },
  serverExternalPackages: ["sharp"],
  devIndicators: {
    position: "bottom-right",
  },
  images: {
    dangerouslyAllowSVG: true,
    contentDispositionType: "attachment",
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
  },
  async headers() {
    return [
      {
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache" },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      },
    ];
  },
};

export default nextConfig;
