// Barra lateral: logo, navegação, card "Aprenda mais" e alternador do modo escuro.
import { Link, NavLink, useLocation } from "react-router";
import { BookOpen, ChevronRight, Home, LayoutGrid, Moon, NotebookPen, RotateCcw, Settings, X } from "lucide-react";
import { useTheme } from "../../stores/theme";

const NAV = [
  { to: "/", label: "Início", icon: Home, end: true },
  { to: "/cursos", label: "Meus Cursos", icon: BookOpen },
  { to: "/revisao", label: "Revisão do dia", icon: RotateCcw },
  { to: "/?fontes=1", label: "Biblioteca", icon: LayoutGrid },
  { to: "/caderno", label: "Caderno", icon: NotebookPen },
  { to: "/configuracoes", label: "Configurações", icon: Settings },
];

export function LogoMark() {
  return (
    <svg width="52" height="52" viewBox="0 0 48 48" aria-hidden="true">
      <defs>
        <linearGradient id="logo-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#e9d5ff" />
          <stop offset=".45" stopColor="#8b5cf6" />
          <stop offset="1" stopColor="#4c1d95" />
        </linearGradient>
      </defs>
      <path d="M8 42V6h8l16 22V6h8v36h-8L16 20v22z" fill="url(#logo-g)" style={{ filter: "drop-shadow(0 0 8px rgba(168,85,247,.7))" }} />
    </svg>
  );
}

function Logo() {
  return (
    <Link to="/" className="flex flex-col items-center gap-2 rounded-xl py-2" aria-label="NEXORA — início">
      <LogoMark />
      <span className="font-display text-lg font-semibold tracking-[0.3em]">NEXORA</span>
    </Link>
  );
}

function Crystal() {
  return (
    <svg viewBox="0 0 100 80" className="float mx-auto h-16 w-20" aria-hidden="true">
      <defs>
        <linearGradient id="cr-a" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#c4b5fd" />
          <stop offset="1" stopColor="#3b0764" />
        </linearGradient>
        <linearGradient id="cr-b" x1="1" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7c3aed" />
          <stop offset="1" stopColor="#1e0a3c" />
        </linearGradient>
      </defs>
      <g style={{ filter: "drop-shadow(0 0 10px rgba(168,85,247,.8))" }}>
        <polygon points="50,4 82,26 70,70 26,74 14,30" fill="url(#cr-b)" />
        <polygon points="50,4 62,34 26,74 14,30" fill="url(#cr-a)" opacity=".9" />
        <polygon points="50,4 82,26 62,34" fill="#ddd6fe" opacity=".55" />
      </g>
    </svg>
  );
}

export function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { theme, toggle } = useTheme();
  const { pathname, search } = useLocation();
  const isLibrary = pathname === "/" && search.includes("fontes=1");

  return (
    <>
      {open && <div className="fixed inset-0 z-30 bg-black/60 backdrop-blur-sm lg:hidden" onClick={onClose} aria-hidden="true" />}
      <aside
        className={`glass fixed top-4 bottom-4 left-4 z-40 flex w-[240px] flex-col overflow-y-auto rounded-3xl px-4 py-5 transition-transform lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-[calc(100%+2rem)]"
        }`}
        style={{ background: "var(--surface-strong)" }}
        aria-label="Menu principal"
      >
        <button className="btn-icon absolute top-3 right-3 h-8 w-8 border-0 lg:hidden" onClick={onClose} aria-label="Fechar menu">
          <X size={16} />
        </button>
        <Logo />

        <nav className="mt-8 space-y-1">
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={label}
              to={to}
              end={end}
              onClick={onClose}
              className={({ isActive }) => {
                // "Início" e "Biblioteca" apontam para a mesma página; só um fica ativo.
                const active = to === "/?fontes=1" ? isLibrary : to === "/" ? isActive && !isLibrary : isActive;
                return `relative flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm transition-colors ${
                  active
                    ? "border border-line-active bg-[linear-gradient(90deg,rgba(139,92,246,.45),rgba(139,92,246,.12))] font-semibold text-fg shadow-[0_0_20px_rgba(139,92,246,.35)] before:absolute before:top-2 before:bottom-2 before:-left-px before:w-[3px] before:rounded-full before:bg-violet-300 before:shadow-[0_0_8px_#c4b5fd]"
                    : "border border-transparent muted hover:bg-primary-soft hover:text-fg"
                }`;
              }}
            >
              <Icon size={19} strokeWidth={1.8} />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="mt-auto space-y-4">
          <div className="card hidden p-4 text-center [@media(min-height:720px)]:block">
            <Crystal />
            <p className="mt-2 text-sm font-semibold">Aprenda mais.</p>
            <p className="muted text-sm">Evolua sempre.</p>
            <Link to="/cursos" onClick={onClose} className="btn-icon mt-3 ml-auto h-8 w-8" aria-label="Ver meus cursos">
              <ChevronRight size={16} />
            </Link>
          </div>

          <div className="flex items-center justify-between border-t border-line px-1 pt-4 text-sm">
            <span className="muted flex items-center gap-2"><Moon size={16} /> Modo Escuro</span>
            <button
              role="switch"
              aria-checked={theme === "dark"}
              aria-label="Modo escuro"
              onClick={toggle}
              className={`relative h-6 w-11 rounded-full transition-colors ${
                theme === "dark" ? "bg-brand shadow-[0_0_14px_rgba(168,85,247,.7)]" : "bg-slate-300"
              }`}
            >
              <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-[left] ${theme === "dark" ? "left-[22px]" : "left-0.5"}`} />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
