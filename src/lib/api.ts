// Cliente da API do servidor. Toda resposta é validada antes de chegar à interface.
import type { z } from "zod";

let unauthorized = () => {};
/** Chamado quando o servidor responde 401 (site público sem login ou com login vencido). */
export const onUnauthorized = (fn: () => void) => void (unauthorized = fn);

export async function post<S extends z.ZodType>(path: string, body: unknown, schema: S): Promise<z.infer<S>> {
  let res: Response;
  try {
    res = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  } catch {
    throw new Error("Não foi possível falar com o servidor. Verifique sua conexão e tente de novo.");
  }
  const data = await res.json().catch(() => null);
  if (res.status === 401) unauthorized();
  if (!res.ok) throw new Error(typeof data?.error === "string" ? data.error : `Erro ${res.status} no servidor.`);
  const parsed = schema.safeParse(data);
  if (!parsed.success) throw new Error("O servidor devolveu dados em formato inesperado.");
  return parsed.data;
}

export const errorMessage = (e: unknown) => (e instanceof Error ? e.message : "Erro inesperado.");
