// Revisão do dia: as questões erradas que vencem hoje, uma por vez.
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { ArrowRight, CheckCircle2, RotateCcw } from "lucide-react";
import { recordReview } from "../lib/activity";
import { today } from "../lib/days";
import * as storage from "../lib/storage";
import { answerInReview, dueReviews, type ReviewItem } from "../modules/review";
import { useCourse } from "../stores/course";
import { QuestionOptions } from "../components/QuestionOptions";

export function ReviewPage() {
  const reviewExercise = useCourse((s) => s.reviewExercise);
  const [items, setItems] = useState<ReviewItem[] | null>(null);
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState<number | null>(null);
  const [correct, setCorrect] = useState(0);

  useEffect(() => {
    storage.listCourses().then((courses) => setItems(dueReviews(courses, today())));
  }, []);

  if (!items) return null;
  const item = items[index];

  const choose = async (option: number) => {
    const hit = option === item.exercise.correctIndex;
    setAnswer(option);
    if (hit) setCorrect((n) => n + 1);
    await reviewExercise(item, (e) => answerInReview(e, hit, today()));
    if (index === items.length - 1) recordReview();
  };

  return (
    <main className="mx-auto max-w-3xl py-8">
      <h1 className="flex items-center gap-2.5 text-2xl font-bold"><RotateCcw size={22} className="text-violet-400" /> Revisão do dia</h1>
      <p className="muted mt-1 text-sm">As questões que você errou voltam depois de 1, 3 e 7 dias, até ficarem na memória.</p>

      {item ? (
        <section className="card mt-6 p-5 sm:p-7">
          <p className="text-accent text-xs font-semibold tracking-wide uppercase">Questão {index + 1} de {items.length}</p>
          <p className="muted mt-1 text-sm">{item.courseTitle} · {item.lessonTitle}</p>
          <p className="mt-4 font-medium">{item.exercise.question}</p>
          <QuestionOptions exercise={item.exercise} answeredIndex={answer} onAnswer={choose} />
          {answer !== null && (
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
              <Link className="btn" to={`/curso/${item.courseId}/aula/${item.lessonId}`}>Rever a aula</Link>
              <button className="btn btn-primary" onClick={() => { setAnswer(null); setIndex(index + 1); }}>
                {index + 1 < items.length ? "Próxima" : "Concluir revisão"} <ArrowRight size={16} />
              </button>
            </div>
          )}
        </section>
      ) : (
        <section className="card mt-6 p-8 text-center">
          <CheckCircle2 size={40} className="mx-auto text-green-600" />
          <p className="mt-3 text-lg font-bold">{items.length ? "Revisão concluída!" : "Nada para revisar hoje"}</p>
          <p className="muted mt-1 text-sm">
            {items.length
              ? `Você acertou ${correct} de ${items.length}.${correct < items.length ? " O que errou volta amanhã." : ""}`
              : "Quando você errar uma questão, ela aparece aqui no dia certo."}
          </p>
          <Link to="/" className="btn btn-primary mt-5">Voltar ao início</Link>
        </section>
      )}
    </main>
  );
}
