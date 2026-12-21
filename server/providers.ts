// Provedores de IA gratuitos (todos compatíveis com OpenAI Chat Completions), em ordem de preferência.
// Um provedor entra na fila quando sua chave está no .env. Se ele estourar o limite (429), ficar sem
// crédito ou falhar, a chamada passa automaticamente para o próximo da lista.

export class UpstreamError extends Error {
  constructor(message: string, readonly status = 502) {
    super(message);
  }
}

type Spec = {
  id: string;
  name: string;
  env: string; // prefixo: <env>_API_KEY, <env>_MODEL, <env>_BASE_URL
  baseUrl?: string;
  model?: string;
  keyless?: boolean; // roda local, sem chave: ativado quando <env>_MODEL estiver definido
};

const SPECS: Spec[] = [
  // Provedor genérico antigo (AI_API_KEY/AI_BASE_URL/AI_MODEL), se você configurou um.
  { id: "custom", name: "Personalizado", env: "AI", baseUrl: "https://api.openai.com/v1" },
  { id: "gemini", name: "Google Gemini", env: "GEMINI", baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai", model: "gemini-flash-latest" },
  { id: "groq", name: "Groq", env: "GROQ", baseUrl: "https://api.groq.com/openai/v1", model: "openai/gpt-oss-120b" },
  { id: "cerebras", name: "Cerebras", env: "CEREBRAS", baseUrl: "https://api.cerebras.ai/v1", model: "gpt-oss-120b" },
  { id: "mistral", name: "Mistral", env: "MISTRAL", baseUrl: "https://api.mistral.ai/v1", model: "mistral-small-latest" },
  { id: "openrouter", name: "OpenRouter", env: "OPENROUTER", baseUrl: "https://openrouter.ai/api/v1", model: "meta-llama/llama-3.3-70b-instruct:free" },
  { id: "github", name: "GitHub Models", env: "GITHUB", baseUrl: "https://models.github.ai/inference", model: "openai/gpt-4.1-mini" },
  { id: "sambanova", name: "SambaNova", env: "SAMBANOVA", baseUrl: "https://api.sambanova.ai/v1", model: "Meta-Llama-3.3-70B-Instruct" },
  { id: "nvidia", name: "NVIDIA NIM", env: "NVIDIA", baseUrl: "https://integrate.api.nvidia.com/v1", model: "meta/llama-3.3-70b-instruct" },
  { id: "cohere", name: "Cohere", env: "COHERE", baseUrl: "https://api.cohere.ai/compatibility/v1", model: "command-a-03-2025" },
  { id: "ollama", name: "Ollama (local)", env: "OLLAMA", baseUrl: "http://localhost:11434/v1", keyless: true },
];

export type Provider = { id: string; name: string; baseUrl: string; model: string; key?: string };

export function configuredProviders(env: NodeJS.ProcessEnv = process.env): Provider[] {
  const out: Provider[] = [];
  for (const s of SPECS) {
    const key = env[`${s.env}_API_KEY`]?.trim();
    const model = env[`${s.env}_MODEL`]?.trim() || s.model;
    const baseUrl = (env[`${s.env}_BASE_URL`]?.trim() || s.baseUrl || "").replace(/\/$/, "");
    if (!model || !baseUrl || (!key && !s.keyless)) continue;
    out.push({ id: s.id, name: s.name, baseUrl, model, key });
  }
  return out;
}

/** Erro de um provedor: o status HTTP decide quanto tempo ele fica de fora. */
export class ProviderError extends Error {
  constructor(message: string, readonly status?: number, readonly retryAfterMs?: number) {
    super(message);
  }
}

// Provedor -> instante (ms) até quando ele fica fora da fila. Só em memória.
const cooldownUntil = new Map<string, number>();

export function resetCooldowns() {
  cooldownUntil.clear();
}

function cooldownFor(e: unknown): number {
  if (!(e instanceof ProviderError) || !e.status) return 0;
  if (e.status === 429) return e.retryAfterMs ?? 60_000; // limite por minuto/dia
  if ([401, 402, 403].includes(e.status)) return 10 * 60_000; // chave inválida ou sem crédito
  return 0;
}

/**
 * Executa `fn` no primeiro provedor disponível; se falhar, tenta o próximo.
 * Provedores que estouraram o limite são pulados até o tempo de espera passar.
 */
export async function withFallback<T>(fn: (p: Provider) => Promise<T>, providers = configuredProviders()): Promise<T> {
  if (!providers.length) {
    throw new UpstreamError("IA não configurada: defina ao menos uma chave (ex.: GEMINI_API_KEY ou GROQ_API_KEY) no .env do servidor.", 503);
  }
  const now = Date.now();
  const ready = providers.filter((p) => (cooldownUntil.get(p.id) ?? 0) <= now);
  if (!ready.length) {
    const wait = Math.ceil((Math.min(...providers.map((p) => cooldownUntil.get(p.id) ?? now)) - now) / 1000);
    throw new UpstreamError(`Todas as APIs de IA atingiram o limite. Tente de novo em ~${Math.max(wait, 1)} s.`, 429);
  }

  const failures: string[] = [];
  let allRateLimited = true;
  for (const p of ready) {
    try {
      return await fn(p);
    } catch (e) {
      const ms = cooldownFor(e);
      if (ms) cooldownUntil.set(p.id, Date.now() + ms);
      if (!(e instanceof ProviderError && e.status === 429)) allRateLimited = false;
      const msg = e instanceof Error ? e.message : String(e);
      failures.push(`${p.name}: ${msg}`);
      console.warn(`[ia] ${p.name} falhou (${msg.slice(0, 120)}); tentando o próximo.`);
    }
  }
  throw new UpstreamError(`Nenhuma API de IA conseguiu responder.\n${failures.join("\n").slice(0, 900)}`, allRateLimited ? 429 : 502);
}

type Message = { role: string; content: string };

/** Uma chamada de chat a um provedor. Devolve o texto da resposta. */
export async function chat(p: Provider, messages: Message[]): Promise<string> {
  let res: Response;
  try {
    res = await fetch(`${p.baseUrl}/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(p.key ? { Authorization: `Bearer ${p.key}` } : {}) },
      body: JSON.stringify({ model: p.model, messages, response_format: { type: "json_object" } }),
      signal: AbortSignal.timeout(180_000),
    });
  } catch (e) {
    throw new ProviderError(`sem conexão (${e instanceof Error ? e.message : e})`);
  }
  if (!res.ok) {
    const retry = Number(res.headers.get("retry-after"));
    const detail = (await res.text()).slice(0, 200);
    throw new ProviderError(`HTTP ${res.status}: ${detail}`, res.status, retry > 0 ? retry * 1000 : undefined);
  }
  const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  return data.choices?.[0]?.message?.content ?? "";
}

/** Tira cercas ```json e texto ao redor que alguns modelos gratuitos adicionam. */
export function extractJson(text: string): unknown {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  return JSON.parse(start >= 0 && end > start ? text.slice(start, end + 1) : text);
}
