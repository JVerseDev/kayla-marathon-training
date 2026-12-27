import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { resolve } from "node:path";

/** The Pocket design guide as a page of its own (`npm run design`). Never part of the real site, and no Supabase keys: its root has no .env. */
export default defineConfig({
  plugins: [react()],
  root: resolve(__dirname, "design"),
  base: "./",
  publicDir: false,
  build: { outDir: resolve(__dirname, "dist-design"), emptyOutDir: true },
});
