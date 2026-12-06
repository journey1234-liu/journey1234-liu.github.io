import { defineConfig } from "vite";

// Deployment base path. Override at build time with `VITE_BASE_PATH`; the
// default matches the GitHub Pages project site.
const DEFAULT_BASE = "/atm-service/";

export default defineConfig({
  base: process.env.VITE_BASE_PATH ?? DEFAULT_BASE,
  build: {
    outDir: "dist",
    target: "es2022",
    sourcemap: false,
  },
});
