// Tela 2 — curso: lista de aulas, pílulas, exercícios, vídeos, caderno e download.
import { useEffect, useState } from "react";
import { Link, Navigate, useParams } from "react-router";
import { ArrowLeft, CheckCircle2, Circle, Download, Loader2, Menu, NotebookPen, PlayCircle, Sparkles } from "lucide-react";
import { allLessons, courseProgress, nextLesson } from "../domain";
import { errorMessage } from "../lib/api";
import * as storage from "../lib/storage";
import { busyKey, useCourse } from "../stores/course";
import { AiPanel } from "../components/AiPanel";
import { PillViewer } from "../components/PillViewer";
import { Exercises } from "../components/Exercises";
import { LessonResult } from "../components/LessonResult";
import { VideoPanel } from "../components/VideoPanel";
import { Notebook } from "../components/Notebook";

export function CoursePage() {
  const { courseId = "", lessonId } = useParams();
  const { course, notFound, load, update, generateLesson, busy } = useCourse();
  const [videosOpen, setVideosOpen] = useState(false);
  const [notebookOpen, setNotebookOpen] = useState(false);
  const [askOpen, setAskOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [resultOpen, setResultOpen] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    load(courseId);
  }, [courseId, load]);

  const ready = course?.id === courseId;
  const lessons = ready ? allLessons(course) : [];
  const lesson = lessons.find((l) => l.id === lessonId);

  // Lembra a última aula aberta e gera o conteúdo da aula sob demanda.
  useEffect(() => {
    if (!lesson) return;
    setError("");
    setMenuOpen(false);
    setResultOpen(false);
    if (course?.lastLessonId !== lesson.id) update((c) => void (c.lastLessonId = lesson.id));
    if (!lesson.pills.length) generateLesson(lesson.id).catch((e) => setError(errorMessage(e)));
  }, [lesson?.id]);

  if (notFound) return <p className="muted p-10 text-center">Curso não encontrado. <Link className="text-violet-600" to="/">Voltar</Link></p>;
  if (!ready) return null;
  if (!lesson) {
    const target = nextLesson(course) ?? lessons.find((l) => l.id === course.lastLessonId) ?? lessons[0];
    return target ? <Navigate to={`/curso/${course.id}/aula/${target.id}`} replace /> : null;
  }

  const index = lessons.indexOf(lesson);
  const progress = courseProgress(course);
  const generating = busy[busyKey(lesson.id, "lesson")];

  const pill = lesson.pills[Math.min(lesson.lastPillIndex, lesson.pills.length - 1)];
  // Dúvidas e caderno usam o mesmo canto da tela: abrir um fecha o outro.
  const ask = () => { setNotebookOpen(false); setAskOpen(true); };

  const download = async () =>
    storage.downloadJson(await storage.exportBackup([course.id]), `${course.title.replace(/[^\p{L}\p{N}]+/gu, "-").toLowerCase()}.json`);

  return (
    <div className="mx-auto grid max-w-7xl gap-6 pt-6 pb-20 xl:pb-6 xl:grid-cols-[280px_1fr_56px]">
      <Link to="/" className="btn w-fit xl:col-span-3">
        <ArrowLeft size={16} /> Voltar ao início
      </Link>

      <button className="btn w-fit xl:hidden" onClick={() => setMenuOpen((v) => !v)} aria-expanded={menuOpen}>
        <Menu size={16} /> Lista de aulas
      </button>

      {/* Lista de aulas */}
      <aside className={`${menuOpen ? "block" : "hidden"} xl:block`}>
        <div className="card max-h-[60dvh] xl:sticky xl:top-20 xl:max-h-[calc(100dvh-6rem)] overflow-y-auto p-4">
          <p className="line-clamp-2 font-semibold">{course.title}</p>
          <div className="progress-track mt-2" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label="Progresso do curso">
            <div className="progress-fill" style={{ width: `${progress}%` }} />
          </div>
          <p className="muted mt-1 text-xs">{progress}% concluído</p>
          <nav className="mt-4 space-y-4" aria-label="Lista de aulas">
            {course.modules.map((m, mi) => (
              <div key={m.id}>
                <p className="mb-1.5 text-xs font-semibold tracking-wide text-violet-600 uppercase dark:text-violet-400">Módulo {mi + 1} · {m.title}</p>
                <ul className="space-y-1">
                  {m.lessons.map((l) => (
                    <li key={l.id}>
                      <Link
                        to={`/curso/${course.id}/aula/${l.id}`}
                        aria-current={l.id === lesson.id ? "page" : undefined}
                        className={`flex items-start gap-2 rounded-lg px-2.5 py-2 text-sm ${
                          l.id === lesson.id ? "bg-violet-50 font-medium text-violet-700 dark:bg-violet-950/50 dark:text-violet-300" : "hover:bg-slate-100 dark:hover:bg-slate-800"
                        }`}
                      >
                        {l.completed ? <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-green-600" /> : <Circle size={16} className="muted mt-0.5 shrink-0" />}
                        {l.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>
      </aside>

      {/* Conteúdo da aula */}
      <main className="min-w-0 space-y-5">
        <header className="card p-5 sm:p-7">
          <p className="muted text-sm">Aula {index + 1} de {lessons.length}</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight">{lesson.title}</h1>
          <p className="muted mt-2">{lesson.description}</p>
        </header>

        {lesson.pills.length ? (
          <PillViewer lesson={lesson} onFinished={() => setResultOpen(true)} onAsk={ask} />
        ) : (
          <div className="card grid min-h-64 place-items-center p-8 text-center">
            {generating ? (
              <p className="muted flex items-center gap-2"><Loader2 className="animate-spin" size={18} /> A IA está escrevendo esta aula...</p>
            ) : (
              <div>
                {error && <p className="mb-3 text-sm text-red-600 dark:text-red-400">{error}</p>}
                <button className="btn btn-primary" onClick={() => { setError(""); generateLesson(lesson.id).catch((e) => setError(errorMessage(e))); }}>
                  <Sparkles size={16} /> Gerar conteúdo da aula
                </button>
              </div>
            )}
          </div>
        )}

        {lesson.pills.length > 0 && <Exercises lesson={lesson} onResult={() => setResultOpen(true)} />}
      </main>

      {/* Ações rápidas */}
      <div className="fixed right-4 bottom-4 z-20 flex gap-2 xl:sticky xl:top-20 xl:right-auto xl:bottom-auto xl:h-fit xl:flex-col">
        <button className="btn-icon shadow-sm" onClick={download} aria-label="Baixar curso (JSON)" title="Baixar curso (JSON)">
          <Download size={18} />
        </button>
        <button className="btn-icon shadow-sm" onClick={() => setVideosOpen(true)} aria-label="Vídeos relacionados" title="Vídeos relacionados">
          <PlayCircle size={18} />
        </button>
        {pill && (
          <button className="btn-icon shadow-sm" onClick={ask} aria-label="Tirar dúvida com a NEXORA AI" title="Tirar dúvida com a NEXORA AI">
            <Sparkles size={18} />
          </button>
        )}
        <button className="btn-icon shadow-sm" onClick={() => { setAskOpen(false); setNotebookOpen((v) => !v); }} aria-label="Caderno" title="Caderno" aria-pressed={notebookOpen}>
          <NotebookPen size={18} />
        </button>
      </div>

      <LessonResult
        course={course}
        lesson={lesson}
        open={resultOpen}
        onClose={() => setResultOpen(false)}
        onExercises={() => {
          setResultOpen(false);
          // Depois de o diálogo fechar: ele devolve o foco ao botão "Concluir" e a rolagem se perderia.
          setTimeout(() => document.getElementById("exercicios")?.scrollIntoView({ behavior: "smooth" }));
        }}
      />
      <VideoPanel lesson={lesson} open={videosOpen} onClose={() => setVideosOpen(false)} />
      {/* Fica montado mesmo fechado para não perder a conversa; a key recomeça a cada aula. */}
      {pill && (
        <div className={`fixed inset-x-2 bottom-2 z-30 h-[75dvh] sm:left-auto sm:w-[380px] ${askOpen ? "" : "hidden"}`}>
          <AiPanel
            key={lesson.id}
            lesson={{
              courseTitle: course.title,
              level: course.level,
              lessonTitle: lesson.title,
              pillTitle: pill.title,
              pillText: [pill.content, ...pill.examples.map((e) => `Exemplo:\n${e}`)].join("\n\n").slice(0, 8000),
            }}
            onClose={() => setAskOpen(false)}
            onMinimize={() => setAskOpen(false)}
          />
        </div>
      )}
      {notebookOpen && <Notebook lessonId={lesson.id} lessonTitle={lesson.title} onClose={() => setNotebookOpen(false)} />}
    </div>
  );
}
