import { execSync } from "node:child_process";
import { resolve } from "node:path";
import { defineConfig } from "vitest/config";

function buildSha(): string {
  const ref = process.env["COMMIT_REF"];
  if (ref) return ref.slice(0, 7);
  try {
    return execSync("git rev-parse --short HEAD", { stdio: ["ignore", "pipe", "ignore"] }).toString().trim() || "dev";
  } catch {
    return "dev";
  }
}

export default defineConfig({
  define: { __BUILD_SHA__: JSON.stringify(buildSha()) },
  build: {
    target: "es2023",
    // particulas.html: escena de depuración de partículas y niebla (R-03 ronda 2).
    rolldownOptions: { input: { main: resolve(import.meta.dirname, "index.html"), particulas: resolve(import.meta.dirname, "particulas.html") } },
  },
  test: { include: ["tests/**/*.test.ts"] },
});
