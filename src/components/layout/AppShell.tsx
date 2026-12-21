// Esqueleto da plataforma: fundo quadriculado, sidebar fixa (gaveta no mobile) e área central com a topbar.
// Páginas que têm o painel NEXORA AI (Início) montam a terceira coluna dentro do próprio conteúdo.
import { useState, type ReactNode } from "react";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";

export function AppShell({ children }: { children: ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);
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
