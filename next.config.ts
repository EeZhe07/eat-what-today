import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // This folder is the whole project; stops Next looking for one further up.
  turbopack: { root: __dirname },
  // Keeps the developer badge off the order slip.
  devIndicators: false,
  agentRules: false,
};

export default nextConfig;
