import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  transpilePackages: ["@oi-agent/agent"],
  // Allow phones / other devices on the LAN to load the dev server.
  // Add the IP/hostname `next dev` prints under "Network" if it differs.
  allowedDevOrigins: ["192.168.14.23", "*.local"],
};

export default nextConfig;
