// Comemoração ao concluir uma aula (ou o curso): o que foi aprendido, os acertos e o próximo passo.
import { Link } from "react-router";
import { ArrowRight, Check, Flame, ListChecks, PartyPopper, Trophy } from "lucide-react";
import { allLessons, nextLesson, score, type Course, type Lesson } from "../domain";
import { readActivity } from "../lib/activity";
import { today } from "../lib/days";
import { isMet, streak } from "../modules/streak";
import { Modal } from "./Modal";
import { daysLabel } from "./StreakCard";

export function LessonResult({ course, lesson, open, onClose, onExercises }: {
  course: Course;
  lesson: Lesson;
  open: boolean;
  onClose: () => void;
  /** Fecha e leva aos exercícios desta aula. */
  onExercises: () => void;
}) {
  const next = nextLesson(course, lesson.id);
  const lessons = allLessons(course);
  const done = lessons.filter((l) => l.completed).length;
  const s = score(lesson.exercises);
  const total = score(lessons.flatMap((l) => l.exercises));
  const pending = !s.total || s.answered < s.total;
  const activity = readActivity();
  const Icon = next ? PartyPopper : Trophy;

  return (
    <Modal open={open} onClose={onClose} title={next ? "Aula concluída" : "Curso concluído"}>
      <div className="text-center">
        <span className="bg-brand mx-auto grid h-16 w-16 place-items-center rounded-full text-white shadow-[var(--glow)]"><Icon size={30} /></span>
        <p className="font-display mt-4 text-2xl font-extrabold">{next ? "Muito bem!" : "Parabéns, você terminou o curso!"}</p>
        <p className="muted mt-1">
          {next ? <>Você concluiu “{lesson.title}”. Já são {done} de {lessons.length} aulas.</> : <>Você concluiu as {lessons.length} aulas de “{course.title}”.</>}
        </p>
        {isMet(activity[today()]) && (
          <p className="mt-3 flex items-center justify-center gap-2 text-sm font-semibold">
            <Flame size={18} className="text-orange-500" /> Meta de hoje cumprida: {daysLabel(streak(activity, today()).days)}
          </p>
        )}
      </div>

      <h3 className="mt-6 font-semibold">O que você aprendeu nesta aula</h3>
      <ul className="mt-2 space-y-2 text-sm">
        {lesson.pills.map((p) => (
          <li key={p.id} className="flex gap-2">
            <Check size={16} className="mt-0.5 shrink-0 text-green-600" /> <span>{p.summary || p.title}</span>
          </li>
        ))}
      </ul>

      <div className="mt-5 rounded-xl bg-primary-soft p-4 text-sm">
        {s.answered > 0 ? (
          <p><strong>{s.correct} de {s.answered}</strong> {s.answered === 1 ? "questão certa" : "questões certas"} nesta aula.{s.answered < s.total && ` Faltam ${s.total - s.answered}.`}</p>
        ) : (
          <p>Que tal testar o que você aprendeu? Os exercícios ajudam a fixar o conteúdo.</p>
        )}
        {!next && total.answered > s.answered && <p className="mt-1">No curso inteiro: <strong>{total.correct} de {total.answered}</strong>.</p>}
      </div>

      <div className="mt-6 flex flex-wrap justify-end gap-2">
        {pending && (
          <button className="btn" onClick={onExercises}>
            <ListChecks size={16} /> {s.answered ? "Terminar exercícios" : "Fazer exercícios"}
          </button>
        )}
        {next ? (
          <Link to={`/curso/${course.id}/aula/${next.id}`} className="btn btn-primary">Próxima aula <ArrowRight size={16} /></Link>
        ) : (
          <Link to="/" className="btn btn-primary">Voltar ao início <ArrowRight size={16} /></Link>
        )}
      </div>
    </Modal>
  );
}
