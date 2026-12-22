// Alternativas de uma questão, com a correção e a explicação depois da resposta.
import { CheckCircle2, XCircle } from "lucide-react";
import type { Exercise } from "../domain";

export function QuestionOptions({ exercise, answeredIndex, onAnswer }: {
  exercise: Exercise;
  answeredIndex: number | null;
  onAnswer: (option: number) => void;
}) {
  const done = answeredIndex !== null;
  return (
    <>
      <div className="mt-2 grid gap-2">
        {exercise.options.map((opt, oi) => {
          const isCorrect = oi === exercise.correctIndex;
          const chosen = oi === answeredIndex;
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
              onClick={() => onAnswer(oi)}
              className={`flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-left text-sm ${style}`}
            >
              {done && isCorrect && <CheckCircle2 size={16} className="shrink-0 text-green-600" />}
              {done && chosen && !isCorrect && <XCircle size={16} className="shrink-0 text-red-600" />}
              {opt}
            </button>
          );
        })}
      </div>
      {done && <p className="muted mt-2 text-sm">{exercise.explanation}</p>}
    </>
  );
}
