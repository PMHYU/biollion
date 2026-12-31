import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  outputFileTracingIncludes: {
    "/api/share/[runId]": ["./assets/fonts/**"],
  },
};

export default nextConfig;
