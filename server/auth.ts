// Acesso por senha única, usado só no site público (Vercel). O login vira um cookie assinado com a própria
// senha: não há sessão guardada no servidor, e trocar a senha desconecta todos os aparelhos.
import { createHash, timingSafeEqual } from "node:crypto";
import { Hono, type MiddlewareHandler } from "hono";
import { getSignedCookie, setSignedCookie } from "hono/cookie";
import { loginRequestSchema } from "../shared/schemas.js";

const COOKIE = "nexora_session";
const MAX_AGE = 365 * 24 * 60 * 60; // segundos
const MIN_LENGTH = 12;
const MAX_FAILURES = 10; // senhas erradas por minuto, somando todos os visitantes

const digest = (s: string) => createHash("sha256").update(s).digest();

export function createAuth(rawPassword: string | undefined) {
  const password = rawPassword?.trim() ?? "";
  const configured = password.length >= MIN_LENGTH;
  const failures: number[] = [];

  const isLoggedIn = async (c: Parameters<MiddlewareHandler>[0]) =>
    configured && Number(await getSignedCookie(c, password, COOKIE)) > Date.now();

  const routes = new Hono();
  routes.get("/", async (c) => c.json({ authenticated: await isLoggedIn(c) }));
  routes.post("/", async (c) => {
    if (!configured)
      return c.json({ error: `Site sem senha configurada: defina NEXORA_PASSWORD (mínimo de ${MIN_LENGTH} caracteres) na Vercel e publique de novo.` }, 503);
    const now = Date.now();
    while (failures.length && now - failures[0] > 60_000) failures.shift();
    if (failures.length >= MAX_FAILURES) return c.json({ error: "Muitas tentativas. Aguarde um minuto." }, 429);

    const body = loginRequestSchema.safeParse(await c.req.json().catch(() => null));
    // Compara os hashes, que têm sempre o mesmo tamanho, em tempo constante.
    if (!body.success || !timingSafeEqual(digest(body.data.password.trim()), digest(password))) {
      failures.push(now);
      return c.json({ error: "Senha incorreta." }, 401);
    }
    await setSignedCookie(c, COOKIE, String(now + MAX_AGE * 1000), password, {
      path: "/",
      httpOnly: true,
      secure: true,
      sameSite: "Strict",
      maxAge: MAX_AGE,
    });
    return c.json({ authenticated: true });
  });

  const guard: MiddlewareHandler = async (c, next) => {
    if (!(await isLoggedIn(c))) return c.json({ error: "Entre com a senha para continuar." }, 401);
    await next();
  };

  return { routes, guard };
}
