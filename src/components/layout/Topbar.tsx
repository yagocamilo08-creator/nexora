// Barra superior: busca global (Ctrl + K), notificações e menu do usuário.
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import { Bell, ChevronDown, Menu, Moon, Search, Settings, Sun, User } from "lucide-react";
import { useProfile } from "../../stores/profile";
import { useTheme } from "../../stores/theme";

export function Avatar({ size = 40 }: { size?: number }) {
  const name = useProfile((s) => s.name.trim());
  const photo = useProfile((s) => s.photo);
  if (photo) {
    return (
      <img
        src={photo}
        alt=""
        className="shrink-0 rounded-full object-cover ring-2 ring-violet-400/40"
        style={{ width: size, height: size }}
        aria-hidden="true"
      />
    );
  }
  return (
    <span
      className="bg-brand grid shrink-0 place-items-center rounded-full font-display font-bold text-white ring-2 ring-violet-400/40"
      style={{ width: size, height: size, fontSize: size * 0.4 }}
      aria-hidden="true"
    >
      {name ? name[0].toUpperCase() : <User size={size * 0.5} />}
    </span>
  );
}

export function Topbar({ onOpenMenu }: { onOpenMenu: () => void }) {
  const navigate = useNavigate();
  const { theme, toggle } = useTheme();
  const [query, setQuery] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const menu = useRef<HTMLDivElement>(null);

  // Ctrl/Cmd + K foca a busca de qualquer tela.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        input.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Fecha o menu do usuário ao clicar fora ou apertar Esc.
  useEffect(() => {
    if (!menuOpen) return;
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !menu.current?.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [menuOpen]);

  return (
    <header className="flex h-16 items-center gap-3">
      <button className="btn-icon shrink-0 lg:hidden" onClick={onOpenMenu} aria-label="Abrir menu">
        <Menu size={18} />
      </button>

      <form
        role="search"
        className="glass flex h-12 min-w-0 flex-1 items-center gap-3 rounded-full px-4 focus-within:border-line-active sm:max-w-xl"
        onSubmit={(e) => {
          e.preventDefault();
          navigate(`/cursos${query.trim() ? `?q=${encodeURIComponent(query.trim())}` : ""}`);
          input.current?.blur();
        }}
      >
        <Search size={18} className="muted shrink-0" />
        <input
          ref={input}
          className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-fg-muted"
          placeholder="Buscar um assunto..."
          aria-label="Buscar nos seus cursos"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <kbd className="muted hidden shrink-0 rounded-md border border-line px-2 py-0.5 font-sans text-xs sm:block">Ctrl + K</kbd>
      </form>

      <div className="ml-auto flex items-center gap-2">
        <button className="btn-icon" aria-label="Notificações (nenhuma nova)" title="Nenhuma notificação nova">
          <Bell size={18} />
        </button>
        <div className="relative" ref={menu}>
          <button
            className="flex items-center gap-1.5 rounded-full p-0.5 pr-1"
            onClick={() => setMenuOpen((v) => !v)}
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            aria-label="Menu do usuário"
          >
            <Avatar />
            <ChevronDown size={16} className={`muted transition-transform ${menuOpen ? "rotate-180" : ""}`} />
          </button>
          {menuOpen && (
            <div role="menu" className="glass absolute right-0 z-30 mt-2 w-52 rounded-2xl p-1.5 shadow-2xl" style={{ background: "var(--surface-strong)" }}>
              <Link role="menuitem" to="/configuracoes" onClick={() => setMenuOpen(false)} className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm hover:bg-primary-soft">
                <Settings size={16} /> Configurações
              </Link>
              <button role="menuitem" onClick={() => { toggle(); setMenuOpen(false); }} className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm hover:bg-primary-soft">
                {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />} Tema {theme === "dark" ? "claro" : "escuro"}
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
