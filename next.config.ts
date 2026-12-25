import type { NextConfig } from "next";

// В GitHub Actions для Pages задаётся GITHUB_PAGES=true: собираем статический сайт в папку out.
// Локально и на сервере (Vercel) всё работает как раньше.
const nextConfig: NextConfig =
  process.env.GITHUB_PAGES === "true"
    ? { output: "export", basePath: "/mpt-diary" }
    : {};

export default nextConfig;
