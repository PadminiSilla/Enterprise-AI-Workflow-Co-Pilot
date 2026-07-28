import { fileURLToPath } from "node:url";

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: process.platform === "win32" ? undefined : "standalone",
  outputFileTracingRoot: fileURLToPath(new URL("../../..", import.meta.url)),
};

export default nextConfig;
