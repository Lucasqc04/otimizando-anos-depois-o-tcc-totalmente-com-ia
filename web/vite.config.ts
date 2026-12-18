import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "node:path";

const API_URL = process.env.VITE_API_PROXY ?? "http://localhost:3333";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { "@": path.resolve(__dirname, "src") } },
  server: {
    port: 5173,
    proxy: {
      "/api": { target: API_URL, changeOrigin: true },
      "/uploads": { target: API_URL, changeOrigin: true },
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          react: ["react", "react-dom", "react-router"],
          ui: ["radix-ui", "cmdk", "motion", "sonner"],
        },
      },
    },
  },
});
