// Caderno: todas as anotações feitas nas aulas, agrupadas por curso.
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { NotebookPen } from "lucide-react";
import type { Course } from "../domain";
import * as storage from "../lib/storage";

type Entry = { course: Course; lessonId: string; lessonTitle: string; text: string };

export function NotesPage() {
  const [groups, setGroups] = useState<[Course, Entry[]][] | null>(null);

  useEffect(() => {
    Promise.all([storage.listCourses(), storage.allNotes()]).then(([courses, notes]) => {
      const result: [Course, Entry[]][] = [];
      for (const course of courses) {
        const entries = course.modules
          .flatMap((m) => m.lessons)
          .filter((l) => notes[l.id]?.trim())
          .map((l) => ({ course, lessonId: l.id, lessonTitle: l.title, text: notes[l.id] }));
        if (entries.length) result.push([course, entries]);
      }
      setGroups(result);
    });
  }, []);

  return (
    <main className="mx-auto max-w-4xl py-8">
      <h1 className="text-3xl font-bold tracking-tight">Caderno</h1>
      <p className="muted mt-1 text-sm">Suas anotações das aulas. Para escrever, abra uma aula e use o botão do caderno.</p>

      {groups?.length === 0 && (
        <div className="card mt-8 p-10 text-center">
          <NotebookPen className="mx-auto text-violet-400" size={32} />
          <p className="muted mt-3">Nenhuma anotação ainda.</p>
        </div>
      )}

      <div className="mt-8 space-y-8">
        {groups?.map(([course, entries]) => (
          <section key={course.id}>
            <h2 className="mb-3 font-semibold">{course.title}</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {entries.map((e) => (
                <Link key={e.lessonId} to={`/curso/${course.id}/aula/${e.lessonId}`} className="card block p-4 hover:border-line-active">
                  <p className="text-sm font-medium">{e.lessonTitle}</p>
                  <p className="muted mt-1.5 line-clamp-4 text-sm whitespace-pre-line">{e.text}</p>
                </Link>
              ))}
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}
