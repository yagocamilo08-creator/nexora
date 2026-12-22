import { afterEach, expect, it, vi } from "vitest";
import { createApp } from "../server/app";
import { resetCooldowns } from "../server/providers";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  resetCooldowns();
});

const ask = (body: unknown) =>
  createApp().request("/api/ai/assistant", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

it("a IA recebe a aula e o trecho abertos; sem aula, a conversa geral continua igual", async () => {
  vi.stubEnv("GEMINI_API_KEY", "k");
  const prompts: string[] = [];
  vi.stubGlobal("fetch", async (_url: string, init: RequestInit) => {
    prompts.push(JSON.parse(String(init.body)).messages.at(-1).content);
    return Response.json({ choices: [{ message: { content: '{"reply":"ok"}' } }] });
  });
  const messages = [{ role: "user", content: "Explique este trecho" }];
  const lesson = { courseTitle: "Física", level: "iniciante", lessonTitle: "Forças", pillTitle: "Inércia", pillText: "Corpos resistem à mudança." };

  expect(await (await ask({ messages, lesson })).json()).toEqual({ reply: "ok" });
  for (const part of ["Física", "Forças", "Inércia", "Corpos resistem à mudança.", "Explique este trecho"]) expect(prompts[0]).toContain(part);

  await ask({ messages });
  expect(prompts[1]).not.toContain("<trecho>");
});
