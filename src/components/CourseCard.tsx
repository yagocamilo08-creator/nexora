// Cartão de curso: capa temática, progresso, play e menu com exclusão (com confirmação).
import { useState, type ReactNode } from "react";
import { Link } from "react-router";
import {
  Atom, BookOpen, Brain, ChefHat, Code2, FlaskConical, Landmark, Languages, Leaf, MoreVertical, Play, Sigma, Trash2,
  type LucideIcon,
} from "lucide-react";
import { courseProgress, type Course } from "../domain";

// Capa escolhida pelo assunto do curso (ícone + gradiente).
const THEMES: [RegExp, LucideIcon, string][] = [
  [/python|program|código|codigo|javascript|typescript|java\b|web|software|html|css|sql/i, Code2, "#4f46e5, #7c3aed 55%, #0e7490"],
  [/intelig[eê]ncia|\bia\b|\bai\b|machine|neural|aprendizado de m/i, Brain, "#6d28d9, #4338ca 55%, #1e1b4b"],
  [/f[ií]sic|qu[aâ]ntic|[aá]tomo|astron|universo/i, Atom, "#1e3a8a, #6d28d9 55%, #0f172a"],
  [/matem|c[aá]lcul|[aá]lgebra|geometr|estat[ií]st/i, Sigma, "#7c3aed, #a21caf 60%, #1e1b4b"],
  [/qu[ií]mic/i, FlaskConical, "#9333ea, #0f766e 60%, #0f172a"],
  [/biolog|sa[uú]de|medic|anatom|ecolog/i, Leaf, "#15803d, #6d28d9 60%, #0f172a"],
  [/hist[oó]ri|filosof|geograf|sociolog/i, Landmark, "#92400e, #7c3aed 60%, #1e1b4b"],
  [/portugu|ingl[eê]s|espanhol|idioma|literat|reda[cç][aã]o|gram[aá]tica/i, Languages, "#be185d, #7c3aed 60%, #1e1b4b"],
  [/culin|cozinh|receit|vegan/i, ChefHat, "#c2410c, #9333ea 60%, #1e1b4b"],
];

function themeFor(c: Course): { icon: LucideIcon; colors: string } {
  const text = `${c.subject} ${c.title}`;
  const hit = THEMES.find(([re]) => re.test(text));
  return hit ? { icon: hit[1], colors: hit[2] } : { icon: BookOpen, colors: "#6366f1, #9333ea 55%, #1e1b4b" };
}

export function CourseCard({ course, onDelete }: { course: Course; onDelete: (c: Course) => void }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const progress = courseProgress(course);
  const lessons = course.modules.reduce((n, m) => n + m.lessons.length, 0);
  const { icon: Icon, colors } = themeFor(course);
  const href = `/curso/${course.id}`;

  return (
    <article className="card group relative flex flex-col overflow-hidden transition-[transform,border-color,box-shadow] duration-300 hover:-translate-y-1 hover:border-line-active hover:shadow-[0_12px_40px_rgba(124,58,237,.3)]">
      <Link to={href} tabIndex={-1} aria-hidden="true" className="relative block aspect-video overflow-hidden">
        <div
          className="absolute inset-0 grid place-items-center transition-transform duration-500 group-hover:scale-[1.03]"
          style={{ background: `radial-gradient(circle at 50% 60%, rgba(255,255,255,.18), transparent 45%), linear-gradient(135deg, ${colors})` }}
        >
          <div className="absolute h-[70%] w-[85%] rotate-[-12deg] rounded-[50%] border border-violet-300/40 shadow-[0_0_24px_rgba(192,132,252,.5)]" />
          <Icon size={64} strokeWidth={1.4} className="relative text-white drop-shadow-[0_0_18px_rgba(233,213,255,.9)]" />
        </div>
        <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/50 to-transparent" />
      </Link>

      <button
        className="absolute top-3 right-3 grid h-8 w-8 place-items-center rounded-lg bg-black/40 text-white backdrop-blur hover:bg-black/60"
        onClick={() => setMenuOpen((v) => !v)}
        aria-label={`Opções de ${course.title}`}
        aria-haspopup="menu"
        aria-expanded={menuOpen}
      >
        <MoreVertical size={16} />
      </button>
      {menuOpen && (
        <div role="menu" className="glass absolute top-12 right-3 z-10 w-40 rounded-xl p-1 shadow-2xl" style={{ background: "var(--surface-strong)" }} onMouseLeave={() => setMenuOpen(false)}>
          <button role="menuitem" className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-red-500 hover:bg-red-500/10" onClick={() => { setMenuOpen(false); setConfirming(true); }}>
            <Trash2 size={15} /> Excluir curso
          </button>
        </div>
      )}

      <div className="flex flex-1 flex-col p-4">
        <h3 className="line-clamp-1 text-lg font-bold">
          <Link to={href} className="rounded hover:text-violet-300">{course.title}</Link>
        </h3>
        <p className="muted mt-1 line-clamp-2 min-h-10 text-sm">{course.description}</p>
        <div className="mt-4 flex items-center gap-3 text-sm">
          <span className="muted flex shrink-0 items-center gap-1.5"><BookOpen size={15} /> {lessons} aulas</span>
          <div className="progress-track flex-1" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label="Progresso">
            <div className="progress-fill" style={{ width: `${progress}%` }} />
          </div>
          <span className="w-9 shrink-0 text-right tabular-nums">{progress}%</span>
          <Link to={href} className="btn-icon btn-primary h-10 w-10 shrink-0" aria-label={`Continuar ${course.title}`}>
            <Play size={16} fill="currentColor" className="ml-0.5" />
          </Link>
        </div>
      </div>

      {confirming && (
        <div role="alertdialog" aria-label={`Confirmar exclusão de ${course.title}`} className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 p-4 text-center" style={{ background: "var(--surface-strong)" }}>
          <p className="font-medium">Excluir este curso?</p>
          <p className="muted text-xs">Esta ação não pode ser desfeita.</p>
          <div className="flex gap-2">
            <button className="btn" onClick={() => setConfirming(false)} autoFocus>Cancelar</button>
            <button className="btn border-red-600 bg-red-600 text-white hover:bg-red-700" onClick={() => onDelete(course)}>Excluir</button>
          </div>
        </div>
      )}
    </article>
  );
}

export function CourseGrid({ children, wide }: { children: ReactNode; wide?: boolean }) {
  // wide = página sem o painel de IA ao lado, então cabem 3 colunas mais cedo.
  return <div className={`grid gap-5 sm:grid-cols-2 ${wide ? "xl:grid-cols-3" : "2xl:grid-cols-3"}`}>{children}</div>;
}
