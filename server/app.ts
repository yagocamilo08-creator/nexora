// API da Nexora: protege as chaves da IA e do YouTube. Não guarda cursos — tudo fica no navegador.
// O mesmo app roda no servidor local (index.ts) e na Vercel (api/index.ts).
import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import type { z } from "zod";
import {
  assistantRequestSchema,
  exercisesRequestSchema,
  lessonRequestSchema,
  outlineRequestSchema,
  youtubeSearchRequestSchema,
} from "../shared/schemas.js";
import { askAssistant, generateExercises, generateLesson, generateOutline, UpstreamError } from "./ai.js";
import type { createAuth } from "./auth.js";
import { configuredProviders } from "./providers.js";
import { searchVideos } from "./youtube.js";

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

/** `auth` ausente = acesso livre; só para o servidor local, que escuta apenas em 127.0.0.1. */
export function createApp(auth?: ReturnType<typeof createAuth>) {
  const app = new Hono();
  app.use("/api/*", bodyLimit({ maxSize: 1024 * 1024 }));

  if (auth) {
    app.route("/api/session", auth.routes);
    app.use("/api/*", auth.guard); // tudo que for registrado daqui em diante exige login
  } else {
    app.get("/api/session", (c) => c.json({ authenticated: true }));
  }

  // Limite simples de requisições por minuto (uso pessoal; protege contra loops acidentais e gastos).
  const hits: number[] = [];
  app.use("/api/*", async (c, next) => {
    const now = Date.now();
    while (hits.length && now - hits[0] > 60_000) hits.shift();
    if (hits.length >= 30) return c.json({ error: "Muitas requisições. Aguarde um minuto." }, 429);
    hits.push(now);
    await next();
  });

  app.post("/api/ai/outline", route(outlineRequestSchema, generateOutline));
  app.post("/api/ai/lesson", route(lessonRequestSchema, generateLesson));
  app.post("/api/ai/exercises", route(exercisesRequestSchema, generateExercises));
  app.post("/api/ai/assistant", route(assistantRequestSchema, askAssistant));
  app.post("/api/youtube/search", route(youtubeSearchRequestSchema, searchVideos));
  app.get("/api/health", (c) => {
    const providers = configuredProviders().map((p) => p.name);
    return c.json({ ai: providers.length > 0, aiProviders: providers, youtube: !!process.env.YOUTUBE_API_KEY });
  });

  return app;
}
