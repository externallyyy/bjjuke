import { existsSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { defineConfig } from "vite";

// Served from https://USERNAME.github.io/REPO/ in production; BASE_PATH can override it.
const base = (process.env.BASE_PATH ?? "/bjjuke/").replace(/\/?$/, "/");

// scripts/build-pages.ts writes these HTML entry points before predev/prebuild finishes.
const root = import.meta.dirname;
const input: Record<string, string> = {};
const home = resolve(root, "index.html");
if (existsSync(home)) input.home = home;
for (const name of ["start-here", "library"]) {
  const file = resolve(root, name, "index.html");
  if (existsSync(file)) input[name] = file;
}
const techniquesDir = resolve(root, "techniques");
if (existsSync(techniquesDir)) {
  for (const slug of readdirSync(techniquesDir)) {
    const file = resolve(techniquesDir, slug, "index.html");
    if (existsSync(file)) input[`technique-${slug}`] = file;
  }
}

export default defineConfig({
  base,
  build: {
    target: "es2022",
    // three.js lives in its own lazily imported chunk; only 3D pages ever fetch it.
    chunkSizeWarningLimit: 800,
    rolldownOptions: { input },
  },
  server: { host: "127.0.0.1", port: 5173 },
  preview: { host: "127.0.0.1", port: 4173 },
});
