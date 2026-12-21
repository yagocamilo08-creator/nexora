import { afterEach, describe, expect, it, vi } from "vitest";
import { configuredProviders, extractJson, ProviderError, resetCooldowns, withFallback, type Provider } from "../server/providers";

const p = (id: string): Provider => ({ id, name: id, baseUrl: "http://x", model: "m", key: "k" });

afterEach(() => {
  resetCooldowns();
  vi.restoreAllMocks();
});

describe("fallback entre APIs de IA", () => {
  it("só entram na fila os provedores com chave, na ordem definida", () => {
    const list = configuredProviders({ GROQ_API_KEY: "g", GEMINI_API_KEY: "a", OLLAMA_MODEL: "qwen" });
    expect(list.map((x) => x.id)).toEqual(["gemini", "groq", "ollama"]);
    expect(configuredProviders({ GROQ_API_KEY: "g", GROQ_MODEL: "outro" })[0].model).toBe("outro");
  });

  it("quando um estoura o limite, usa o próximo e pula o primeiro nas chamadas seguintes", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const calls: string[] = [];
    const fn = async (x: Provider) => {
      calls.push(x.id);
      if (x.id === "a") throw new ProviderError("limite", 429);
      return x.id;
    };
    expect(await withFallback(fn, [p("a"), p("b")])).toBe("b");
    expect(await withFallback(fn, [p("a"), p("b")])).toBe("b");
    expect(calls).toEqual(["a", "b", "b"]);
  });

  it("avisa quando todos estão no limite", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const fn = async () => {
      throw new ProviderError("limite", 429, 30_000);
    };
    await expect(withFallback(fn, [p("a"), p("b")])).rejects.toMatchObject({ status: 429 });
    await expect(withFallback(fn, [p("a"), p("b")])).rejects.toThrow(/atingiram o limite/);
  });

  it("sem nenhuma chave, explica o que configurar", async () => {
    await expect(withFallback(async () => 1, [])).rejects.toMatchObject({ status: 503 });
  });

  it("extrai JSON mesmo com cercas de código", () => {
    expect(extractJson('```json\n{"a":1}\n```')).toEqual({ a: 1 });
  });
});
