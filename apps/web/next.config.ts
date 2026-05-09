import type { NextConfig } from "next";

// Allow phones / other devices on the LAN to load the dev server. Configure
// via NEXT_DEV_ALLOWED_ORIGINS in .env.local (comma-separated). The IP/host
// printed under "Network:" by `next dev` is what you want here.
const allowedDevOrigins = (process.env.NEXT_DEV_ALLOWED_ORIGINS ?? "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

const nextConfig: NextConfig = {
  reactStrictMode: true,
  transpilePackages: ["@oi-agent/agent"],
  allowedDevOrigins:
    allowedDevOrigins.length > 0 ? allowedDevOrigins : ["*.local"],
};

export default nextConfig;
