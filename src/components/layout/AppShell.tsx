// Esqueleto da plataforma: fundo quadriculado, sidebar fixa (gaveta no mobile) e área central com a topbar.
// Páginas que têm o painel NEXORA AI (Início) montam a terceira coluna dentro do próprio conteúdo.
import { useEffect, useState, type ReactNode } from "react";
import { useLocation } from "react-router";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";

export function AppShell({ children }: { children: ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => void window.scrollTo(0, 0), [pathname]); // cada tela ou aula começa do topo
  return (
    <>
      <div className="grid-paper" aria-hidden="true" />
      <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
      <div className="min-w-0 px-4 pb-6 lg:pl-[272px] lg:pr-6">
        <div className="pt-4">
          <Topbar onOpenMenu={() => setMenuOpen(true)} />
        </div>
        {children}
      </div>
    </>
  );
}
