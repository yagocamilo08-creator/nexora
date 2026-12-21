import { describe, expect, it } from "vitest";
import { createApp } from "../server/app";
import { createAuth } from "../server/auth";

const PASSWORD = "uma-senha-bem-longa";
const login = (app: ReturnType<typeof createApp>, password: string) =>
  app.request("/api/session", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password }) });
const cookieOf = (res: Response) => res.headers.get("set-cookie")!.split(";")[0];

describe("acesso ao site por senha", () => {
  it("sem login, nenhuma rota da API responde", async () => {
    const app = createApp(createAuth(PASSWORD));
    for (const path of ["ai/outline", "ai/lesson", "ai/exercises", "ai/assistant", "youtube/search"])
      expect((await app.request(`/api/${path}`, { method: "POST", body: "{}" })).status).toBe(401);
    expect((await app.request("/api/health")).status).toBe(401);
    expect(await (await app.request("/api/session")).json()).toEqual({ authenticated: false });
  });

  it("a senha certa libera a API por um cookie protegido", async () => {
    const app = createApp(createAuth(PASSWORD));
    const res = await login(app, PASSWORD);
    expect(res.status).toBe(200);
    expect(res.headers.get("set-cookie")).toMatch(/HttpOnly; Secure; SameSite=Strict/);
    const headers = { cookie: cookieOf(res) };
    expect((await app.request("/api/health", { headers })).status).toBe(200);
    expect(await (await app.request("/api/session", { headers })).json()).toEqual({ authenticated: true });
  });

  it("recusa senha errada e cookie adulterado ou de outra senha", async () => {
    const app = createApp(createAuth(PASSWORD));
    expect((await login(app, "errada")).status).toBe(401);
    const other = cookieOf(await login(createApp(createAuth("outra-senha-bem-longa")), "outra-senha-bem-longa"));
    for (const cookie of [other, "nexora_session=9999999999999", "nexora_session=9999999999999.abc"])
      expect((await app.request("/api/health", { headers: { cookie } })).status).toBe(401);
  });

  it("sem senha configurada, ou curta demais, o site fica fechado", async () => {
    for (const p of [undefined, "", "curta"]) {
      const app = createApp(createAuth(p));
      expect((await login(app, p ?? "x")).status).toBe(503);
      expect((await app.request("/api/health")).status).toBe(401);
    }
  });

  it("bloqueia depois de muitas senhas erradas", async () => {
    const app = createApp(createAuth(PASSWORD));
    for (let i = 0; i < 10; i++) await login(app, "errada");
    expect((await login(app, PASSWORD)).status).toBe(429);
  });

  it("o servidor local continua sem senha", async () => {
    expect((await createApp().request("/api/health")).status).toBe(200);
  });
});
