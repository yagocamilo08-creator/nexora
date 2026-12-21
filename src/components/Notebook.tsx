// Caderno de anotações por aula, salvo automaticamente no dispositivo.
import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import * as storage from "../lib/storage";

export function Notebook({ lessonId, lessonTitle, onClose }: { lessonId: string; lessonTitle: string; onClose: () => void }) {
  const [text, setText] = useState<string | null>(null);
  const [saved, setSaved] = useState(true);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const pending = useRef<string | null>(null);

  useEffect(() => {
    setText(null);
    storage.getNote(lessonId).then(setText);
    // Ao trocar de aula ou fechar, grava o que ainda não foi salvo.
    return () => {
      clearTimeout(timer.current);
      if (pending.current !== null) storage.saveNote(lessonId, pending.current);
      pending.current = null;
    };
  }, [lessonId]);

  const change = (value: string) => {
    setText(value);
    setSaved(false);
    pending.current = value;
    clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      await storage.saveNote(lessonId, value);
      pending.current = null;
      setSaved(true);
    }, 500);
  };

  return (
    <aside className="card fixed right-4 bottom-4 z-30 flex h-[60dvh] w-[min(420px,calc(100%-2rem))] flex-col shadow-2xl" aria-label="Caderno">
      <header className="flex items-center justify-between border-b border-slate-200 px-4 py-2.5 dark:border-slate-800">
        <div className="min-w-0">
          <p className="font-semibold">Caderno</p>
          <p className="muted truncate text-xs">{lessonTitle} · {saved ? "salvo" : "salvando..."}</p>
        </div>
        <button className="btn-icon h-8 w-8 border-0" onClick={onClose} aria-label="Fechar caderno"><X size={18} /></button>
      </header>
      <textarea
        className="flex-1 resize-none bg-transparent p-4 text-sm leading-6 outline-none"
        placeholder="Suas anotações sobre esta aula..."
        value={text ?? ""}
        disabled={text === null}
        onChange={(e) => change(e.target.value)}
        autoFocus
      />
    </aside>
  );
}
