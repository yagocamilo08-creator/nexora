// Servidor local (npm run dev e app de desktop): a API de app.ts + a interface compilada.
import { readFileSync } from "node:fs";
import { serve } from "@hono/node-server";
import { serveStatic } from "@hono/node-server/serve-static";
import { createApp } from "./app.js";

try {
  process.loadEnvFile(".env");
} catch {
  console.warn("[api] .env não encontrado — copie .env.example para .env");
}

const app = createApp();

// Interface já compilada (npm run build): é o que o app de desktop abre. No dev, o Vite serve a interface.
// assets/ tem hash no nome e nunca muda; o resto (index.html) é sempre revalidado, senão o app
// continua mostrando a interface antiga depois de um novo build.
app.use("/*", async (c, next) => {
  await next();
  c.res.headers.set("Cache-Control", c.req.path.startsWith("/assets/") ? "public, max-age=31536000, immutable" : "no-cache");
});
app.use("/*", serveStatic({ root: "./dist" }));
// Rotas da interface (ex.: /curso/...) não são arquivos: devolve o index.html para o React Router.
app.get("*", (c) => (c.req.path.startsWith("/api/") ? c.notFound() : c.html(readFileSync("dist/index.html", "utf8"))));

const port = Number(process.env.API_PORT) || 8790; // precisa bater com o proxy em vite.config.ts
// Escuta só em localhost: a API não fica exposta na rede.
export const server = serve({ fetch: app.fetch, port, hostname: "127.0.0.1" }, () => console.log(`[api] http://localhost:${port}`)).on(
  "error",
  (e: NodeJS.ErrnoException) =>
    // Porta ocupada = outra cópia (npm run dev ou o app) já está servindo; ela atende no lugar desta.
    console.error(e.code === "EADDRINUSE" ? `[api] porta ${port} já está em uso` : e),
);
