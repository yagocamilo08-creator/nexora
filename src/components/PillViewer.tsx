// Leitura guiada: uma pílula por vez, com progresso salvo automaticamente.
import { ArrowLeft, ArrowRight, Check, Sparkles } from "lucide-react";
import type { Lesson } from "../domain";
import { useCourse } from "../stores/course";
import { Markdown } from "./Markdown";

export function PillViewer({ lesson, onFinished, onAsk }: { lesson: Lesson; onFinished: () => void; onAsk: () => void }) {
  const { updateLesson, completeLesson } = useCourse();
  const total = lesson.pills.length;
  const index = Math.min(lesson.lastPillIndex, total - 1);
  const pill = lesson.pills[index];
  const last = index === total - 1;

  const go = (to: number) =>
    updateLesson(lesson.id, (l) => {
      if (to > index) l.pills[index].completed = true;
      l.lastPillIndex = to;
    });

  const finish = async () => {
    await completeLesson(lesson.id);
    onFinished();
  };

  return (
    <article className="card p-5 sm:p-7">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-semibold tracking-wide text-violet-600 uppercase dark:text-violet-400">
          Pílula {index + 1} de {total}
        </p>
        <button className="btn" onClick={onAsk}><Sparkles size={15} className="text-violet-400" /> Tirar dúvida</button>
      </div>
      <h2 className="mt-1 text-xl font-semibold">{pill.title}</h2>
      <div className="mt-2">
        <Markdown text={pill.content} />
      </div>
      {pill.examples.length > 0 && (
        <section className="mt-5">
          <h3 className="mb-1 font-semibold">Exemplo prático</h3>
          {pill.examples.map((ex, i) => (
            <Markdown key={i} text={ex.includes("```") ? ex : "```\n" + ex + "\n```"} />
          ))}
        </section>
      )}
      {pill.summary && (
        <p className="mt-5 rounded-xl border-l-4 border-violet-500 bg-violet-50 px-4 py-3 text-sm dark:bg-violet-950/40">
          <strong>Resumo:</strong> {pill.summary}
        </p>
      )}

      <nav className="mt-7 flex flex-wrap items-center justify-between gap-3" aria-label="Navegação entre pílulas">
        <button className="btn" disabled={index === 0} onClick={() => go(index - 1)}>
          <ArrowLeft size={16} /> Anterior
        </button>
        <div className="order-first flex w-full flex-wrap justify-center gap-1.5 sm:order-none sm:w-auto sm:flex-1">
          {lesson.pills.map((p, i) => (
            <button
              key={p.id}
              onClick={() => go(i)}
              aria-label={`Ir para pílula ${i + 1}: ${p.title}`}
              aria-current={i === index}
              className={`h-2.5 rounded-full transition-all ${
                i === index ? "w-6 bg-violet-600" : p.completed ? "w-2.5 bg-violet-300 dark:bg-violet-800" : "w-2.5 bg-slate-200 dark:bg-slate-700"
              }`}
            />
          ))}
        </div>
        {last ? (
          <button className="btn btn-primary" onClick={finish}>
            <Check size={16} /> Concluir aula
          </button>
        ) : (
          <button className="btn btn-primary" onClick={() => go(index + 1)}>
            Próxima <ArrowRight size={16} />
          </button>
        )}
      </nav>
    </article>
  );
}
