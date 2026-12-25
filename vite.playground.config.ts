import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { resolve } from "node:path";

/** The pet playground as a page of its own (`npm run playground`). Never part of the real site, and no Supabase keys: its root has no .env. */
export default defineConfig({
  plugins: [react()],
  root: resolve(__dirname, "playground"),
  base: "./",
  publicDir: false,
  define: { "import.meta.env.VITE_PLAYGROUND": "true" },
  build: { outDir: resolve(__dirname, "dist-playground"), emptyOutDir: true },
});
