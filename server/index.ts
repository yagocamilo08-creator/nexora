// Servidor de API: protege as chaves da IA e do YouTube. Não guarda cursos — tudo fica no navegador.
import { readFileSync } from "node:fs";
import { Hono } from "hono";
import { serve } from "@hono/node-server";
import { serveStatic } from "@hono/node-server/serve-static";
import { bodyLimit } from "hono/body-limit";
import type { z } from "zod";
import {
  assistantRequestSchema,
  exercisesRequestSchema,
  lessonRequestSchema,
  outlineRequestSchema,
  youtubeSearchRequestSchema,
} from "../shared/schemas";
import { askAssistant, generateExercises, generateLesson, generateOutline, UpstreamError } from "./ai";
import { configuredProviders } from "./providers";
import { searchVideos } from "./youtube";

try {
  process.loadEnvFile(".env");
} catch {
  console.warn("[api] .env não encontrado — copie .env.example para .env");
}

const app = new Hono();
app.use("/api/*", bodyLimit({ maxSize: 1024 * 1024 }));

// Limite simples de requisições por minuto (uso pessoal; protege contra loops acidentais e gastos).
const hits: number[] = [];
app.use("/api/*", async (c, next) => {
  const now = Date.now();
  while (hits.length && now - hits[0] > 60_000) hits.shift();
  if (hits.length >= 30) return c.json({ error: "Muitas requisições. Aguarde um minuto." }, 429);
  hits.push(now);
  await next();
});

function route<S extends z.ZodType>(schema: S, handler: (body: z.infer<S>) => Promise<unknown>) {
  return async (c: { req: { json: () => Promise<unknown> }; json: (b: unknown, s?: number) => Response }) => {
    const body = schema.safeParse(await c.req.json().catch(() => null));
    if (!body.success) return c.json({ error: "Requisição inválida." }, 400);
    try {
      return c.json(await handler(body.data));
    } catch (e) {
      const status = e instanceof UpstreamError ? e.status : 500;
      console.error("[api]", e);
      return c.json({ error: e instanceof Error ? e.message : "Erro inesperado." }, status);
    }
  };
}

app.post("/api/ai/outline", route(outlineRequestSchema, generateOutline));
app.post("/api/ai/lesson", route(lessonRequestSchema, generateLesson));
app.post("/api/ai/exercises", route(exercisesRequestSchema, generateExercises));
app.post("/api/ai/assistant", route(assistantRequestSchema, askAssistant));
app.post("/api/youtube/search", route(youtubeSearchRequestSchema, searchVideos));
app.get("/api/health", (c) => {
  const providers = configuredProviders().map((p) => p.name);
  return c.json({ ai: providers.length > 0, aiProviders: providers, youtube: !!process.env.YOUTUBE_API_KEY });
});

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
