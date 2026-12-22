import { useState } from "react";
import { Loader2, PartyPopper, RotateCcw, Sparkles } from "lucide-react";
import { score, type Lesson } from "../domain";
import { errorMessage } from "../lib/api";
import { today } from "../lib/days";
import { answerInLesson, resetAnswers } from "../modules/review";
import { busyKey, useCourse } from "../stores/course";
import { QuestionOptions } from "./QuestionOptions";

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
            <button className="btn" onClick={() => updateLesson(lesson.id, (l) => resetAnswers(l.exercises, today()))}>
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
              <QuestionOptions
                exercise={ex}
                answeredIndex={ex.answeredIndex}
                onAnswer={(oi) => updateLesson(lesson.id, (l) => answerInLesson(l.exercises[qi], oi, today()))}
              />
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
