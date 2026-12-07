import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { resolve } from "node:path";

export default defineConfig({
  plugins: [react()],
  base: "./",
  server: { port: 5183 },
  // Two pages: the real app, and the public demo at /demo/ (localStorage only, no sign-in).
  build: { rollupOptions: { input: { main: resolve(__dirname, "index.html"), demo: resolve(__dirname, "demo/index.html") } } },
});
