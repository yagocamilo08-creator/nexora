// Início: hero "Explore o conhecimento", barra de criação de curso, categorias, últimos cursos e o painel NEXORA AI.
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import {
  ArrowRight, Atom, ChevronRight, Code2, FlaskConical, Landmark, LayoutGrid, Leaf, Library, Sigma, Sparkles,
  type LucideIcon,
} from "lucide-react";
import type { Course } from "../domain";
import * as storage from "../lib/storage";
import { CreateCourseDialog } from "../components/CreateCourseDialog";
import { SourcesDialog } from "../components/SourcesDialog";
import { CourseCard, CourseGrid } from "../components/CourseCard";
import { ContinueCard } from "../components/ContinueCard";
import { ReviewCard } from "../components/ReviewCard";
import { StreakCard } from "../components/StreakCard";
import { AiPanel } from "../components/AiPanel";
import { StudyIllustration } from "../components/StudyIllustration";
import { Avatar } from "../components/layout/Topbar";
import { useProfile } from "../stores/profile";

const CATEGORIES: [string, LucideIcon][] = [
  ["Matemática", Sigma],
  ["Programação", Code2],
  ["Física", Atom],
  ["Química", FlaskConical],
  ["Biologia", Leaf],
  ["História", Landmark],
];
const MORE = ["Português", "Cálculo", "Python", "Inglês", "Filosofia", "Inteligência Artificial", "Culinária vegana"];

function Greeting() {
  const name = useProfile((s) => s.name.trim());
  return (
    <Link to="/configuracoes" className="relative z-10 mb-8 flex w-fit items-center gap-4 rounded-2xl" title="Editar perfil">
      <Avatar size={64} />
      <div>
        <p className="font-display text-2xl font-extrabold sm:text-3xl">
          Olá{name ? `, ${name}` : ""}! <span aria-hidden="true">👋</span>
        </p>
        <p className="muted text-sm">
          {name ? "Continue aprendendo e evolua a cada dia!" : "Toque aqui para colocar seu nome e foto."}
        </p>
      </div>
    </Link>
  );
}

export function Home() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [subject, setSubject] = useState("");
  const [courses, setCourses] = useState<Course[]>([]);
  const [sourceIds, setSourceIds] = useState<string[]>([]);
  const [createOpen, setCreateOpen] = useState(false);
  const [showMore, setShowMore] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  // Coluna da IA no desktop: o usuário pode fechá-la; a escolha fica salva.
  const [dockOpen, setDockOpen] = useState(() => localStorage.getItem("nexora.aiDock") !== "closed");
  const setDock = (open: boolean) => {
    setDockOpen(open);
    localStorage.setItem("nexora.aiDock", open ? "open" : "closed");
  };
  const [dockMinimized, setDockMinimized] = useState(false);
  const prompt = useRef<HTMLInputElement>(null);
  const sourcesOpen = params.get("fontes") === "1";

  const refresh = () => storage.listCourses().then(setCourses);
  useEffect(() => {
    refresh();
  }, []);

  // ?assunto=... (vindo da busca sem resultados) já abre a criação do curso.
  useEffect(() => {
    const s = params.get("assunto");
    if (s === null) return;
    setParams({}, { replace: true });
    if (s.trim()) start(s.trim());
    else focusPrompt();
  }, [params]);

  const start = (s: string) => {
    setSubject(s);
    setCreateOpen(true);
  };
  const focusPrompt = () => {
    setAiOpen(false);
    prompt.current?.focus();
    prompt.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  };
  const pick = (s: string) => {
    setSubject(s);
    prompt.current?.focus();
  };

  return (
    <div className={`grid gap-6 ${dockOpen && !dockMinimized ? "xl:grid-cols-[minmax(0,1fr)_300px]" : ""}`}>
      <main className="min-w-0 pb-20 xl:pb-0">
        {/* Hero */}
        <section className="hero relative isolate pt-10 pb-4 sm:pt-14">
          <StudyIllustration />
          <Greeting />
          <ContinueCard courses={courses} />
          <ReviewCard courses={courses} />
          {courses.length > 0 && <StreakCard />}
          <div className="relative z-10 max-w-2xl">
            <h1 className="font-display text-5xl leading-[1.05] font-extrabold tracking-[-0.02em] sm:text-6xl 2xl:text-7xl">
              Explore o<br />
              <span className="text-accent">conhecimento.</span>
            </h1>
            <p className="mt-5 max-w-md text-lg text-[#5b5670] dark:text-[#b4b4c5]">
              Transforme qualquer curiosidade em aprendizado de verdade com a NEXORA.
            </p>
          </div>

          <form
            className="glass relative z-10 mt-8 flex max-w-3xl items-center gap-2 rounded-full p-1.5 pl-5 shadow-[0_0_40px_rgba(124,58,237,.18)] focus-within:border-line-active"
            onSubmit={(e) => {
              e.preventDefault();
              if (subject.trim()) start(subject.trim());
            }}
          >
            <Sparkles size={20} className="shrink-0 text-violet-400" />
            <input
              ref={prompt}
              className="min-w-0 flex-1 bg-transparent py-3 outline-none placeholder:text-fg-muted"
              placeholder="O que você quer aprender?"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              aria-label="O que você quer aprender?"
            />
            <button
              type="button"
              className="btn-icon relative h-11 w-11 shrink-0 border-0 bg-transparent"
              onClick={() => setParams({ fontes: "1" })}
              aria-label="Fontes do curso (Biblioteca)"
              title="Fontes do curso"
            >
              <Library size={18} />
              {sourceIds.length > 0 && (
                <span className="bg-brand absolute -top-1 -right-1 grid h-5 min-w-5 place-items-center rounded-full px-1 text-xs text-white">{sourceIds.length}</span>
              )}
            </button>
            <button className="btn btn-primary h-12 shrink-0 rounded-full px-5 sm:px-6" disabled={!subject.trim()}>
              <Sparkles size={16} /> <span className="hidden sm:inline">Criar curso</span> <ChevronRight size={16} />
            </button>
          </form>

          <div className="relative z-10 mt-5 flex max-w-4xl flex-wrap gap-2.5">
            {CATEGORIES.map(([label, Icon]) => (
              <button key={label} className="chip" onClick={() => pick(label)}>
                <Icon size={17} className="text-violet-400" /> {label}
              </button>
            ))}
            {showMore && MORE.map((label) => (
              <button key={label} className="chip" onClick={() => pick(label)}>{label}</button>
            ))}
            <button className="chip" onClick={() => setShowMore((v) => !v)} aria-expanded={showMore}>
              <LayoutGrid size={17} className="text-violet-400" /> {showMore ? "Ver menos" : "Ver mais"}
            </button>
          </div>
        </section>

        {/* Meus Cursos */}
        <section className="mt-10" aria-labelledby="meus-cursos">
          <div className="mb-4 flex items-center justify-between">
            <h2 id="meus-cursos" className="flex items-center gap-2.5 text-xl font-bold">
              <Sparkles size={22} className="text-violet-300 drop-shadow-[0_0_8px_rgba(196,181,253,.8)]" /> Meus Cursos
            </h2>
            {courses.length > 0 && (
              <Link to="/cursos" className="muted flex items-center gap-1 rounded text-sm hover:text-violet-300">
                Ver todos <ArrowRight size={15} />
              </Link>
            )}
          </div>
          {courses.length === 0 ? (
            <p className="muted rounded-2xl border border-dashed border-line p-8 text-center text-sm">
              Nenhum curso ainda. Comece digitando um assunto acima.
            </p>
          ) : (
            <CourseGrid>
              {courses.slice(0, 3).map((c) => (
                <CourseCard key={c.id} course={c} onDelete={async (x) => { await storage.deleteCourse(x.id); refresh(); }} />
              ))}
            </CourseGrid>
          )}
        </section>
      </main>

      {/* Painel NEXORA AI: coluna fixa no desktop, gaveta inferior no tablet/mobile */}
      {/* Fica montado mesmo fechado para não perder a conversa. */}
      {/* Minimizado, a coluna some (display: contents) e só a barra fixa no canto fica visível. */}
      <aside
        className={`hidden ${!dockOpen ? "" : dockMinimized ? "xl:contents" : "xl:sticky xl:top-4 xl:mt-14 xl:block xl:h-[calc(100vh-8rem)]"}`}
      >
        <AiPanel
          courses={courses}
          onCreateCourse={(s) => (s ? start(s) : focusPrompt())}
          onClose={() => setDock(false)}
          onMinimizedChange={setDockMinimized}
        />
      </aside>
      <button
        className={`btn-primary fixed right-5 bottom-5 z-20 flex h-14 items-center gap-2 rounded-full px-5 ${dockOpen ? "xl:hidden" : ""}`}
        onClick={() => (window.matchMedia("(min-width: 1280px)").matches ? setDock(true) : setAiOpen(true))}
        aria-label="Abrir NEXORA AI"
      >
        <Sparkles size={18} /> NEXORA AI
      </button>
      {/* Gaveta sempre montada (só escondida) para não perder a conversa; minimizar volta ao botão flutuante. */}
      <div className={`fixed inset-0 z-40 xl:hidden ${aiOpen ? "" : "hidden"}`}>
        <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setAiOpen(false)} aria-hidden="true" />
        <div className="absolute inset-x-2 bottom-2 h-[85dvh] sm:left-auto sm:w-[380px]">
          <AiPanel
            courses={courses}
            onCreateCourse={(s) => (s ? start(s) : focusPrompt())}
            onClose={() => setAiOpen(false)}
            onMinimize={() => setAiOpen(false)}
          />
        </div>
      </div>

      <SourcesDialog
        open={sourcesOpen}
        onClose={() => setParams({}, { replace: true })}
        selected={sourceIds}
        onSelectedChange={setSourceIds}
        onCourseImported={refresh}
      />
      <CreateCourseDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        subject={subject}
        sourceIds={sourceIds}
        onCreated={(c) => navigate(`/curso/${c.id}`)}
      />
    </div>
  );
}

