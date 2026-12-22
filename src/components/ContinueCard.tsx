// "Continuar de onde parei": o curso inacabado mais recente e a próxima aula, no topo do início.
import { Link } from "react-router";
import { Play } from "lucide-react";
import { allLessons, continueFrom, courseProgress, type Course } from "../domain";

export function ContinueCard({ courses }: { courses: Course[] }) {
  const target = continueFrom(courses);
  if (!target) return null;
  const { course, lesson } = target;
  const lessons = allLessons(course);
  const progress = courseProgress(course);
  const started = progress > 0 || !!course.lastLessonId;

  return (
    <section className="card relative z-10 mb-6 max-w-3xl p-5" style={{ background: "var(--surface-strong)" }} aria-labelledby="continuar">
      <h2 id="continuar" className="text-accent text-sm font-semibold">{started ? "Continuar de onde parei" : "Comece seu curso"}</h2>
      <div className="mt-2 flex flex-wrap items-center gap-4">
        <div className="min-w-0 flex-1 basis-60">
          <p className="line-clamp-2 text-lg font-bold">{lesson.title}</p>
          <p className="muted line-clamp-1 text-sm">Aula {lessons.indexOf(lesson) + 1} de {lessons.length} · {course.title}</p>
          <div className="mt-3 flex items-center gap-3 text-sm">
            <div className="progress-track flex-1" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label="Progresso do curso">
              <div className="progress-fill" style={{ width: `${progress}%` }} />
            </div>
            <span className="tabular-nums">{progress}%</span>
          </div>
        </div>
        <Link to={`/curso/${course.id}/aula/${lesson.id}`} className="btn btn-primary w-full py-3 sm:w-auto sm:px-6">
          <Play size={16} fill="currentColor" /> {started ? "Continuar" : "Começar"}
        </Link>
      </div>
    </section>
  );
}
