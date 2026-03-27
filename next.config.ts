import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["hashconnect", "@hashgraph/sdk"],
  turbopack: {},
};

export default nextConfig;
