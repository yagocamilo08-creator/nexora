// Meus Cursos: todos os cursos salvos, com a busca da topbar (?q=).
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { Search, Sparkles } from "lucide-react";
import type { Course } from "../domain";
import * as storage from "../lib/storage";
import { CourseCard, CourseGrid } from "../components/CourseCard";

const normalize = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

export function CoursesPage() {
  const [params, setParams] = useSearchParams();
  const query = params.get("q") ?? "";
  const [courses, setCourses] = useState<Course[] | null>(null);

  const refresh = () => storage.listCourses().then(setCourses);
  useEffect(() => {
    refresh();
  }, []);

  const q = normalize(query.trim());
  const shown = (courses ?? []).filter((c) => !q || normalize(`${c.title} ${c.subject} ${c.description}`).includes(q));

  return (
    <main className="mx-auto max-w-7xl py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Meus Cursos</h1>
          <p className="muted mt-1 text-sm">{courses ? `${courses.length} curso(s) salvos neste dispositivo.` : "Carregando..."}</p>
        </div>
        <label className="glass flex h-11 w-full items-center gap-2 rounded-full px-4 focus-within:border-line-active sm:w-72">
          <Search size={16} className="muted" />
          <input
            className="min-w-0 flex-1 bg-transparent text-sm outline-none"
            placeholder="Filtrar cursos..."
            value={query}
            onChange={(e) => setParams(e.target.value ? { q: e.target.value } : {}, { replace: true })}
            aria-label="Filtrar cursos"
          />
        </label>
      </div>

      <div className="mt-8">
        {courses && shown.length === 0 ? (
          <div className="card p-10 text-center">
            <p className="muted">{query ? `Nenhum curso encontrado para "${query}".` : "Nenhum curso ainda."}</p>
            <Link to={`/?assunto=${encodeURIComponent(query)}`} className="btn btn-primary mt-4">
              <Sparkles size={16} /> {query ? `Criar curso sobre "${query}"` : "Criar meu primeiro curso"}
            </Link>
          </div>
        ) : (
          <CourseGrid wide>
            {shown.map((c) => (
              <CourseCard key={c.id} course={c} onDelete={async (x) => { await storage.deleteCourse(x.id); refresh(); }} />
            ))}
          </CourseGrid>
        )}
      </div>
    </main>
  );
}
