// Revisão espaçada: a questão errada volta em 1 dia; a cada acerto, em 3 e 7 dias; depois sai da revisão.
import { allLessons, type Course, type Exercise } from "../domain";
import { addDays } from "../lib/days";

const INTERVALS = [1, 3, 7];

const restart = (day: string) => ({ stage: 0, due: addDays(day, INTERVALS[0]) });
const isWrong = (e: Exercise) => e.answeredIndex !== null && e.answeredIndex !== e.correctIndex;

export function isDue(e: Exercise, day: string): boolean {
  if (e.review) return e.review.due <= day;
  return e.review === undefined && isWrong(e); // erro salvo antes de a revisão existir
}

/** Resposta dada na aula. O acerto não adianta a agenda: só a revisão faz isso. */
export function answerInLesson(e: Exercise, option: number, day: string) {
  e.answeredIndex = option;
  if (isWrong(e)) e.review = restart(day);
}

/** "Refazer": limpa as respostas sem perder os erros. */
export function resetAnswers(exercises: Exercise[], day: string) {
  for (const e of exercises) {
    if (e.review === undefined && isWrong(e)) e.review = { stage: 0, due: day };
    e.answeredIndex = null;
  }
}

/** Resposta dada na revisão do dia. */
export function answerInReview(e: Exercise, correct: boolean, day: string) {
  const stage = (e.review?.stage ?? 0) + 1;
  if (!correct) e.review = restart(day);
  else e.review = stage < INTERVALS.length ? { stage, due: addDays(day, INTERVALS[stage]) } : null;
}

export type ReviewItem = { courseId: string; courseTitle: string; lessonId: string; lessonTitle: string; exercise: Exercise };

export const dueReviews = (courses: Course[], day: string): ReviewItem[] =>
  courses.flatMap((c) =>
    allLessons(c).flatMap((l) =>
      l.exercises
        .filter((e) => isDue(e, day))
        .map((exercise) => ({ courseId: c.id, courseTitle: c.title, lessonId: l.id, lessonTitle: l.title, exercise })),
    ),
  );
