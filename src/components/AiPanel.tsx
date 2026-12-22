// Painel NEXORA AI: saudação, ações rápidas e conversa com o assistente (/api/ai/assistant).
import { useEffect, useId, useRef, useState } from "react";
import { BookOpen, ChevronRight, ChevronUp, CircleHelp, Lightbulb, ListChecks, Loader2, Minus, RotateCcw, Send, Sparkles, TrendingUp, X } from "lucide-react";
import { assistantReplySchema, type AssistantMessage, type LessonContext } from "../../shared/schemas";
import { courseProgress, type Course } from "../domain";
import { errorMessage, post } from "../lib/api";
import { useProfile } from "../stores/profile";
import { Markdown } from "./Markdown";

function Mascot() {
  // Ids únicos: há dois painéis na página, e gradientes da cópia escondida (display: none) não pintam a visível.
  const id = useId();
  return (
    <div className="relative mx-auto grid h-40 w-full place-items-center">
      <div className="absolute h-36 w-36 rounded-full bg-violet-600/40 blur-3xl" />
      <div className="absolute h-24 w-56 rotate-[-14deg] rounded-[50%] border border-violet-400/50 shadow-[0_0_18px_rgba(192,132,252,.5)]" />
      <svg viewBox="0 0 120 120" className="float relative h-36 w-36" aria-hidden="true">
        <defs>
          <linearGradient id={`${id}rb-body`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#f5f3ff" />
            <stop offset="1" stopColor="#a5a1c9" />
          </linearGradient>
          <linearGradient id={`${id}rb-book`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#a78bfa" />
            <stop offset="1" stopColor="#4c1d95" />
          </linearGradient>
        </defs>
        {/* antenas / fones */}
        <rect x="20" y="30" width="10" height="22" rx="5" fill="#8b5cf6" />
        <rect x="90" y="30" width="10" height="22" rx="5" fill="#8b5cf6" />
        {/* cabeça */}
        <rect x="26" y="14" width="68" height="54" rx="24" fill={`url(#${id}rb-body)`} />
        <rect x="34" y="24" width="52" height="34" rx="16" fill="#120a26" />
        <ellipse cx="49" cy="41" rx="6" ry="7" fill="#c4b5fd" style={{ filter: "drop-shadow(0 0 4px #a78bfa)" }} />
        <ellipse cx="71" cy="41" rx="6" ry="7" fill="#c4b5fd" style={{ filter: "drop-shadow(0 0 4px #a78bfa)" }} />
        <path d="M54 51 q6 4 12 0" stroke="#c4b5fd" strokeWidth="2" fill="none" strokeLinecap="round" />
        {/* corpo */}
        <rect x="36" y="70" width="48" height="36" rx="16" fill={`url(#${id}rb-body)`} />
        {/* livro */}
        <path d="M30 84 L60 90 L90 84 L90 110 L60 116 L30 110 Z" fill={`url(#${id}rb-book)`} />
        <path d="M60 90 V116" stroke="#ddd6fe" strokeWidth="1.5" />
        <circle cx="32" cy="92" r="7" fill={`url(#${id}rb-body)`} />
        <circle cx="88" cy="92" r="7" fill={`url(#${id}rb-body)`} />
      </svg>
    </div>
  );
}

const ACTIONS = [
  { id: "create", label: "Criar um novo curso", icon: Sparkles },
  { id: "explain", label: "Explicar um assunto", icon: Lightbulb },
  { id: "solve", label: "Resolver exercícios", icon: ListChecks },
  { id: "suggest", label: "Sugerir próximos estudos", icon: TrendingUp },
] as const;

// Dentro da aula: perguntas prontas sobre o trecho aberto, sempre à mão acima do campo de texto.
const LESSON_ACTIONS = [
  { label: "Explique mais simples", prompt: "Explique este trecho de um jeito mais simples.", icon: Lightbulb },
  { label: "Dê outro exemplo", prompt: "Dê outro exemplo prático deste trecho, diferente dos que já estão na aula.", icon: BookOpen },
  { label: "Faça uma pergunta", prompt: "Faça uma pergunta curta para eu testar se entendi este trecho, sem dar a resposta ainda.", icon: CircleHelp },
];

export function AiPanel({ lesson, courses = [], onCreateCourse, onClose, onMinimize, onMinimizedChange }: {
  /** Trecho aberto na aula; com ele, o painel tira dúvidas da aula em vez de mostrar as ações gerais. */
  lesson?: LessonContext;
  courses?: Course[];
  /** Abre a criação de curso (com o assunto digitado, se houver). */
  onCreateCourse?: (subject: string) => void;
  /** Fecha o painel (gaveta no mobile, coluna no desktop). */
  onClose?: () => void;
  /** Substitui o minimizar padrão (barra fixa no canto inferior direito), ex.: a gaveta do mobile vira o botão flutuante. */
  onMinimize?: () => void;
  /** Avisa quando o painel minimiza/expande (para a página liberar a coluna). */
  onMinimizedChange?: (minimized: boolean) => void;
}) {
  const name = useProfile((s) => s.name.trim());
  const [minimized, setMinimized] = useState(false);
  const [messages, setMessages] = useState<AssistantMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const log = useRef<HTMLDivElement>(null);

  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight, behavior: "smooth" });
  }, [messages, busy]);

  async function send(text: string) {
    const content = text.trim();
    if (!content || busy) return;
    const next = [...messages, { role: "user" as const, content }].slice(-20);
    setMessages(next);
    setDraft("");
    setError("");
    setBusy(true);
    try {
      const { reply } = await post("/api/ai/assistant", { messages: next.map((m) => ({ ...m, content: m.content.slice(0, 4000) })), lesson }, assistantReplySchema);
      setMessages([...next, { role: "assistant", content: reply }]);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  function prefill(text: string) {
    setDraft(text);
    requestAnimationFrame(() => input.current?.focus());
  }

  function action(id: (typeof ACTIONS)[number]["id"]) {
    if (id === "create") return onCreateCourse?.(draft.trim());
    if (id === "explain") return prefill("Explique de forma simples: ");
    if (id === "solve") return prefill("Me ajude a resolver passo a passo: ");
    const summary = courses.slice(0, 10).map((c) => `${c.title} (${courseProgress(c)}% concluído)`).join("; ");
    send(summary ? `Meus cursos: ${summary}. Sugira o que devo estudar a seguir e por quê.` : "Ainda não tenho cursos. Sugira bons primeiros assuntos para estudar.");
  }

  return (
    <section
      className={`card flex min-h-0 flex-col rounded-3xl ${minimized ? "fixed right-5 bottom-5 z-30 px-4 py-3 shadow-[0_8px_30px_rgba(0,0,0,.45)]" : "h-full p-4"}`}
      style={{ background: "var(--surface-strong)" }}
      aria-label="NEXORA AI"
    >
      <header className="flex items-center gap-2 px-1">
        <span className="bg-brand grid h-8 w-8 shrink-0 place-items-center rounded-lg shadow-[0_0_14px_rgba(168,85,247,.6)]"><Sparkles size={16} className="text-white" /></span>
        <h2 className="font-display font-bold whitespace-nowrap">NEXORA AI</h2>
        <span className="ml-auto flex items-center gap-1.5 text-xs">
          <span className="h-2 w-2 rounded-full bg-online shadow-[0_0_8px_var(--online)]" /> Online
        </span>
        {messages.length > 0 && !minimized && (
          <button className="btn-icon h-8 w-8 border-0" onClick={() => { setMessages([]); setError(""); }} aria-label="Nova conversa" title="Nova conversa">
            <RotateCcw size={15} />
          </button>
        )}
        <button
          className="btn-icon h-8 w-8 border-0"
          onClick={() => {
            if (onMinimize) return onMinimize();
            setMinimized(!minimized);
            onMinimizedChange?.(!minimized);
          }}
          aria-expanded={!minimized}
          aria-label={minimized ? "Expandir NEXORA AI" : "Minimizar NEXORA AI"}
          title={minimized ? "Expandir" : "Minimizar"}
        >
          {minimized ? <ChevronUp size={16} /> : <Minus size={16} />}
        </button>
        {onClose && (
          <button className="btn-icon h-8 w-8 border-0" onClick={onClose} aria-label="Fechar NEXORA AI" title="Fechar"><X size={16} /></button>
        )}
      </header>

      {!minimized && <>
      <div ref={log} className="-mx-1 mt-3 min-h-0 flex-1 overflow-y-auto px-1" aria-live="polite">
        {messages.length === 0 ? (
          <>
            <Mascot />
            <div className="glass mx-auto -mt-2 w-fit rounded-2xl px-5 py-2.5 text-center">
              <p className="font-semibold">Olá{name ? `, ${name}` : ""}!</p>
              <p className="muted text-sm">{lesson ? "O que ficou difícil nesta aula?" : "Como posso te ajudar hoje?"}</p>
            </div>
            {!lesson && <ul className="mt-5 space-y-2">
              {ACTIONS.map(({ id, label, icon: Icon }) => (
                <li key={id}>
                  <button className="glass flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-left text-sm hover:border-line-active hover:bg-primary-soft" onClick={() => action(id)}>
                    <Icon size={18} className="shrink-0 text-violet-400" />
                    <span className="flex-1">{label}</span>
                    <ChevronRight size={15} className="muted" />
                  </button>
                </li>
              ))}
            </ul>}
          </>
        ) : (
          <div className="space-y-3 pb-2">
            {messages.map((m, i) =>
              m.role === "user" ? (
                <p key={i} className="bg-brand ml-6 rounded-2xl rounded-br-md px-3.5 py-2 text-sm text-white">{m.content}</p>
              ) : (
                <div key={i} className="glass prose-pill mr-2 rounded-2xl rounded-bl-md px-3.5 py-1 text-sm [&_p]:my-2 [&_p]:leading-6">
                  <Markdown text={m.content} />
                </div>
              ),
            )}
            {busy && <p className="muted flex items-center gap-2 text-sm"><Loader2 size={15} className="animate-spin" /> Pensando...</p>}
          </div>
        )}
        {error && <p className="mt-3 rounded-xl bg-red-500/10 p-3 text-sm text-red-400" role="alert">{error}</p>}
      </div>

      {lesson && (
        <div className="mt-3">
          <p className="muted truncate px-1 text-xs">Sobre: {lesson.pillTitle}</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {LESSON_ACTIONS.map(({ label, prompt, icon: Icon }) => (
              <button key={label} className="chip px-3 py-1.5 text-xs disabled:opacity-50" disabled={busy} onClick={() => send(prompt)}>
                <Icon size={14} className="text-violet-400" /> {label}
              </button>
            ))}
          </div>
        </div>
      )}

      <form
        className="glass mt-3 flex items-center gap-2 rounded-2xl p-1.5 pl-4 focus-within:border-line-active"
        onSubmit={(e) => {
          e.preventDefault();
          send(draft);
        }}
      >
        <input
          ref={input}
          className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-fg-muted"
          placeholder="Digite sua pergunta..."
          aria-label="Pergunta para a NEXORA AI"
          value={draft}
          maxLength={4000}
          onChange={(e) => setDraft(e.target.value)}
        />
        <button className="btn-primary grid h-10 w-10 shrink-0 place-items-center rounded-xl disabled:opacity-50" disabled={!draft.trim() || busy} aria-label="Enviar pergunta">
          <Send size={16} />
        </button>
      </form>
      </>}
    </section>
  );
}
