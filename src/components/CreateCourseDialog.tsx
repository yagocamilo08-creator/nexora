// Criação de curso: configurar → proposta da IA → revisar/editar → criar.
import { useEffect, useState } from "react";
import { Loader2, RefreshCw, Sparkles, Trash2 } from "lucide-react";
import { outlineSchema, type Level, type Outline, type Source } from "../../shared/schemas";
import { emptyVideoSlots, newId, SCHEMA_VERSION, type Course } from "../domain";
import { errorMessage, post } from "../lib/api";
import * as storage from "../lib/storage";
import { Modal } from "./Modal";

const levels: { value: Level; label: string }[] = [
  { value: "iniciante", label: "Básico" },
  { value: "intermediario", label: "Intermediário" },
  { value: "avancado", label: "Avançado" },
];

function toCourse(o: Outline, subject: string, level: Level, target: number | undefined, sources: Source[]): Course {
  const now = new Date().toISOString();
  return {
    schemaVersion: SCHEMA_VERSION,
    id: newId(),
    title: o.title,
    subject,
    description: o.description,
    level,
    depthMode: target ? "manual" : "automatic",
    targetLessons: target,
    sources,
    modules: o.modules.map((m) => ({
      id: newId(),
      title: m.title,
      description: m.description,
      lessons: m.lessons.map((l) => ({
        id: newId(),
        title: l.title,
        description: l.description,
        pills: [],
        videoQuery: "",
        videos: emptyVideoSlots(),
        exercises: [],
        completed: false,
        lastPillIndex: 0,
      })),
    })),
    createdAt: now,
    updatedAt: now,
  };
}

export function CreateCourseDialog(props: {
  open: boolean;
  onClose: () => void;
  subject: string;
  sourceIds: string[];
  onCreated: (course: Course) => void;
}) {
  const [subject, setSubject] = useState(props.subject);
  const [level, setLevel] = useState<Level>("iniciante");
  const [manual, setManual] = useState(false);
  const [target, setTarget] = useState(8);
  const [outline, setOutline] = useState<Outline | null>(null);
  const [sources, setSources] = useState<Source[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!props.open) return;
    setSubject(props.subject);
    setOutline(null);
    setError("");
    storage.listSources().then((all) => setSources(all.filter((s) => props.sourceIds.includes(s.id))));
  }, [props.open, props.subject, props.sourceIds]);

  async function propose() {
    setLoading(true);
    setError("");
    try {
      const result = await post(
        "/api/ai/outline",
        {
          subject,
          level,
          targetLessons: manual ? target : undefined,
          sources: sources.map(({ kind, title, content }) => ({ kind, title, content })),
        },
        outlineSchema,
      );
      setOutline(result);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }

  async function create() {
    if (!outline) return;
    const course = toCourse(outline, subject, level, manual ? target : undefined, sources);
    await storage.saveCourse(course);
    props.onCreated(course);
  }

  const edit = (fn: (o: Outline) => void) =>
    setOutline((o) => {
      if (!o) return o;
      const next = structuredClone(o);
      fn(next);
      next.modules = next.modules.filter((m) => m.lessons.length);
      return next;
    });

  const totalLessons = outline?.modules.reduce((n, m) => n + m.lessons.length, 0) ?? 0;

  return (
    <Modal open={props.open} onClose={props.onClose} title="Criação de curso" wide>
      {!outline ? (
        <div className="space-y-5">
          <label className="block space-y-1.5">
            <span className="text-sm font-medium">Assunto</span>
            <input className="input" value={subject} onChange={(e) => setSubject(e.target.value)} />
          </label>
          <div className="grid gap-5 sm:grid-cols-2">
            <fieldset className="space-y-1.5">
              <legend className="mb-1.5 text-sm font-medium">Nível</legend>
              <div className="flex flex-wrap gap-2">
                {levels.map((l) => (
                  <button key={l.value} className={`btn flex-1 ${level === l.value ? "btn-primary" : ""}`} onClick={() => setLevel(l.value)} aria-pressed={level === l.value}>
                    {l.label}
                  </button>
                ))}
              </div>
            </fieldset>
            <fieldset className="space-y-1.5">
              <legend className="mb-1.5 text-sm font-medium">Quantidade de aulas</legend>
              <div className="flex gap-2">
                <button className={`btn flex-1 ${!manual ? "btn-primary" : ""}`} onClick={() => setManual(false)} aria-pressed={!manual}>
                  Automática
                </button>
                <button className={`btn flex-1 ${manual ? "btn-primary" : ""}`} onClick={() => setManual(true)} aria-pressed={manual}>
                  Manual
                </button>
                {manual && (
                  <input
                    type="number"
                    min={1}
                    max={40}
                    className="input w-20"
                    value={target}
                    onChange={(e) => setTarget(Math.min(40, Math.max(1, Number(e.target.value) || 1)))}
                    aria-label="Número de aulas"
                  />
                )}
              </div>
            </fieldset>
          </div>
          <p className="muted text-sm">
            {manual
              ? "A IA vai adaptar o conteúdo ao limite escolhido e avisar se ele for insuficiente."
              : "A IA avalia a complexidade do assunto e decide quantas aulas são necessárias."}
            {sources.length > 0 && ` ${sources.length} fonte(s) serão usadas como base.`}
          </p>
          {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950/50 dark:text-red-300">{error}</p>}
          <div className="flex justify-end">
            <button className="btn btn-primary" disabled={!subject.trim() || loading} onClick={propose}>
              {loading ? <Loader2 className="animate-spin" size={16} /> : <Sparkles size={16} />}
              {loading ? "Analisando o assunto..." : "Gerar proposta"}
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          <div>
            <input className="input text-lg font-semibold" value={outline.title} onChange={(e) => edit((o) => void (o.title = e.target.value))} aria-label="Título do curso" />
            <p className="muted mt-2 text-sm">{outline.description}</p>
          </div>
          <div className="rounded-xl bg-violet-50 p-4 text-sm dark:bg-violet-950/40">
            <p>
              <strong>Complexidade {{ baixa: "baixa", media: "média", alta: "alta" }[outline.analysis.complexity]}</strong> · {totalLessons} aulas em {outline.modules.length} módulo(s)
            </p>
            <p className="mt-1">{outline.analysis.rationale}</p>
            {outline.analysis.prerequisites.length > 0 && <p className="mt-1">Pré-requisitos: {outline.analysis.prerequisites.join(", ")}</p>}
          </div>
          <ol className="space-y-4">
            {outline.modules.map((m, mi) => (
              <li key={mi}>
                <p className="mb-2 text-xs font-semibold tracking-wide text-violet-600 uppercase dark:text-violet-400">Módulo {mi + 1} · {m.title}</p>
                <ul className="space-y-1.5">
                  {m.lessons.map((l, li) => (
                    <li key={li} className="flex items-center gap-2">
                      <input
                        className="input py-1.5"
                        value={l.title}
                        onChange={(e) => edit((o) => void (o.modules[mi].lessons[li].title = e.target.value))}
                        aria-label={`Título da aula ${li + 1}`}
                      />
                      <button className="btn-icon h-8 w-8 shrink-0 border-0" aria-label={`Remover aula ${l.title}`} onClick={() => edit((o) => void o.modules[mi].lessons.splice(li, 1))}>
                        <Trash2 size={15} />
                      </button>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <div className="flex flex-wrap justify-end gap-2">
            <button className="btn" onClick={() => setOutline(null)}>Ajustar configurações</button>
            <button className="btn" onClick={propose} disabled={loading}>
              {loading ? <Loader2 className="animate-spin" size={16} /> : <RefreshCw size={16} />} Outra proposta
            </button>
            <button className="btn btn-primary" onClick={create} disabled={!totalLessons || outline.modules.some((m) => m.lessons.some((l) => !l.title.trim()))}>
              Criar curso
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}
