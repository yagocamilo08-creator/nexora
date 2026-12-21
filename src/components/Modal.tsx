import { useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";

/** Diálogo modal nativo (<dialog>): foco, Esc e acessibilidade vêm do navegador. */
export function Modal(props: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    if (props.open && !d.open) d.showModal();
    if (!props.open && d.open) d.close();
  }, [props.open]);

  return (
    <dialog
      ref={ref}
      onClose={props.onClose}
      onClick={(e) => e.target === ref.current && props.onClose()}
      className={`card m-auto w-[calc(100%-2rem)] p-0 text-inherit shadow-2xl backdrop:bg-slate-950/50 backdrop:backdrop-blur-sm ${
        props.wide ? "max-w-4xl" : "max-w-xl"
      }`}
    >
      {props.open && (
        <div className="flex max-h-[85dvh] flex-col">
          <header className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
            <h2 className="font-semibold">{props.title}</h2>
            <button className="btn-icon h-8 w-8 border-0" onClick={props.onClose} aria-label="Fechar">
              <X size={18} />
            </button>
          </header>
          <div className="overflow-y-auto p-5">{props.children}</div>
        </div>
      )}
    </dialog>
  );
}
