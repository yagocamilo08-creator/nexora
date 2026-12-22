import { useState } from "react";
import { CheckCircle2, Loader2, PartyPopper, RotateCcw, Sparkles, XCircle } from "lucide-react";
import { score, type Lesson } from "../domain";
import { errorMessage } from "../lib/api";
import { busyKey, useCourse } from "../stores/course";

export function Exercises({ lesson, onResult }: { lesson: Lesson; onResult: () => void }) {
  const { generateExercises, updateLesson, busy } = useCourse();
  const [error, setError] = useState("");
  const loading = busy[busyKey(lesson.id, "exercises")];
  const { total, answered, correct } = score(lesson.exercises);

  const generate = () => {
    setError("");
    generateExercises(lesson.id).catch((e) => setError(errorMessage(e)));
  };

  return (
    <section id="exercicios" className="card scroll-mt-4 p-5 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">Exercícios</h2>
        {lesson.exercises.length > 0 && (
          <div className="flex items-center gap-2">
            <span className="muted text-sm">{correct}/{total} corretas</span>
            <button className="btn" onClick={() => updateLesson(lesson.id, (l) => l.exercises.forEach((e) => (e.answeredIndex = null)))}>
              <RotateCcw size={15} /> Refazer
            </button>
          </div>
        )}
      </div>

      {lesson.exercises.length === 0 ? (
        <div className="mt-3">
          <p className="muted text-sm">Pratique o que aprendeu nesta aula com questões geradas a partir do conteúdo.</p>
          <button className="btn btn-primary mt-3" onClick={generate} disabled={loading}>
            {loading ? <Loader2 className="animate-spin" size={16} /> : <Sparkles size={16} />}
            {loading ? "Gerando exercícios..." : "Gerar exercícios"}
          </button>
        </div>
      ) : (
        <ol className="mt-4 space-y-6">
          {lesson.exercises.map((ex, qi) => (
            <li key={ex.id}>
              <p className="font-medium">{qi + 1}. {ex.question}</p>
              <div className="mt-2 grid gap-2">
                {ex.options.map((opt, oi) => {
                  const done = ex.answeredIndex !== null;
                  const isCorrect = oi === ex.correctIndex;
                  const chosen = oi === ex.answeredIndex;
                  const style = !done
                    ? "border-slate-200 hover:border-violet-400 dark:border-slate-700"
                    : isCorrect
                      ? "border-green-500 bg-green-50 dark:bg-green-900/30"
                      : chosen
                        ? "border-red-500 bg-red-50 dark:bg-red-900/30"
                        : "border-slate-200 opacity-60 dark:border-slate-700";
                  return (
                    <button
                      key={oi}
                      disabled={done}
                      onClick={() => updateLesson(lesson.id, (l) => (l.exercises[qi].answeredIndex = oi))}
                      className={`flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-left text-sm ${style}`}
                    >
                      {done && isCorrect && <CheckCircle2 size={16} className="shrink-0 text-green-600" />}
                      {done && chosen && !isCorrect && <XCircle size={16} className="shrink-0 text-red-600" />}
                      {opt}
                    </button>
                  );
                })}
              </div>
              {ex.answeredIndex !== null && <p className="muted mt-2 text-sm">{ex.explanation}</p>}
            </li>
          ))}
        </ol>
      )}
      {lesson.completed && total > 0 && answered === total && (
        <button className="btn btn-primary mt-6" onClick={onResult}><PartyPopper size={16} /> Ver resultado da aula</button>
      )}
      {error && <p className="mt-3 text-sm text-red-600 dark:text-red-400">{error}</p>}
    </section>
  );
}
