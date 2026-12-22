import { loadEnv } from "vite";
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig(({ mode }) => {
  // Só lê API_PORT do .env; nenhuma chave vai para o navegador.
  const apiPort = loadEnv(mode, process.cwd(), "").API_PORT || "8790";
  return {
    plugins: [react(), tailwindcss()],
    test: { setupFiles: ["tests/setup.ts"] },
    server: {
      port: 5173,
      proxy: { "/api": `http://127.0.0.1:${apiPort}` },
    },
  };
});
