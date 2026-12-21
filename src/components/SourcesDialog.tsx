// Tela 1.2 — fontes do estudante (arquivos, sites, texto copiado) e carregar curso salvo.
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, FileText, FolderOpen, Globe, Trash2, Type, Upload } from "lucide-react";
import type { Source } from "../../shared/schemas";
import { newId } from "../domain";
import { errorMessage } from "../lib/api";
import * as storage from "../lib/storage";
import { Modal } from "./Modal";

const MAX = 60_000;
const icon = { file: FileText, site: Globe, text: Type };

export function SourcesDialog(props: {
  open: boolean;
  onClose: () => void;
  selected: string[];
  onSelectedChange: (ids: string[]) => void;
  onCourseImported: () => void;
}) {
  const [sources, setSources] = useState<Source[]>([]);
  const [view, setView] = useState<"list" | "sites" | "text">("list");
  const [draft, setDraft] = useState("");
  const [message, setMessage] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const courseRef = useRef<HTMLInputElement>(null);

  const refresh = () => storage.listSources().then(setSources);
  useEffect(() => {
    if (props.open) {
      refresh();
      setView("list");
      setMessage("");
    }
  }, [props.open]);

  async function add(list: Omit<Source, "id" | "createdAt">[]) {
    const created = list.map((s) => ({ ...s, id: newId(), createdAt: new Date().toISOString() }));
    for (const s of created) await storage.saveSource(s);
    props.onSelectedChange([...props.selected, ...created.map((s) => s.id)]);
    await refresh();
    setView("list");
    setDraft("");
  }

  async function onFiles(files: FileList | null) {
    if (!files?.length) return;
    const list = [];
    for (const f of Array.from(files)) {
      const content = await f.text();
      list.push({ kind: "file" as const, title: f.name.slice(0, 200), content: content.slice(0, MAX) });
    }
    await add(list);
    if (fileRef.current) fileRef.current.value = "";
  }

  function saveSites() {
    const urls = draft
      .split(/\s+/)
      .map((u) => u.trim())
      .filter((u) => /^https?:\/\/\S+$/i.test(u));
    if (!urls.length) return setMessage("Nenhum link válido (use http:// ou https://).");
    add(urls.map((u) => ({ kind: "site" as const, title: u.slice(0, 200), content: u })));
  }

  async function onCourseFile(files: FileList | null) {
    const f = files?.[0];
    if (!f) return;
    try {
      const r = await storage.importBackup(JSON.parse(await f.text()), "merge");
      setMessage(`Curso carregado: ${r.added} novo(s), ${r.updated} atualizado(s), ${r.skipped} já existente(s).`);
      props.onCourseImported();
    } catch (e) {
      setMessage(errorMessage(e));
    }
    if (courseRef.current) courseRef.current.value = "";
  }

  const toggle = (id: string) =>
    props.onSelectedChange(props.selected.includes(id) ? props.selected.filter((x) => x !== id) : [...props.selected, id]);

  return (
    <Modal open={props.open} onClose={props.onClose} title="Fontes do curso" wide>
      {view === "list" ? (
        <div className="grid gap-5 sm:grid-cols-[1fr_200px]">
          <div className="min-h-56 space-y-2">
            {sources.length === 0 && (
              <p className="muted rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm dark:border-slate-700">
                As fontes salvas vão aparecer aqui. As marcadas serão usadas pela IA ao criar o próximo curso.
              </p>
            )}
            {sources.map((s) => {
              const Icon = icon[s.kind];
              return (
                <label key={s.id} className="flex items-center gap-3 rounded-xl border border-slate-200 p-3 dark:border-slate-800">
                  <input type="checkbox" checked={props.selected.includes(s.id)} onChange={() => toggle(s.id)} className="accent-violet-600" />
                  <Icon size={16} className="shrink-0 text-violet-600" />
                  <span className="min-w-0 flex-1 truncate text-sm">{s.title}</span>
                  <button
                    className="btn-icon h-8 w-8 border-0"
                    aria-label={`Excluir fonte ${s.title}`}
                    onClick={async (e) => {
                      e.preventDefault();
                      await storage.deleteSource(s.id);
                      props.onSelectedChange(props.selected.filter((x) => x !== s.id));
                      refresh();
                    }}
                  >
                    <Trash2 size={15} />
                  </button>
                </label>
              );
            })}
          </div>
          <div className="flex flex-col gap-2">
            <button className="btn justify-start" onClick={() => fileRef.current?.click()}>
              <Upload size={16} /> Enviar arquivos
            </button>
            <button className="btn justify-start" onClick={() => setView("sites")}>
              <Globe size={16} /> Sites
            </button>
            <button className="btn justify-start" onClick={() => setView("text")}>
              <Type size={16} /> Texto copiado
            </button>
            <button className="btn justify-start" onClick={() => courseRef.current?.click()}>
              <FolderOpen size={16} /> Carregar curso
            </button>
            <p className="muted mt-1 text-xs">Arquivos de texto: .txt, .md, .csv, .json, .html</p>
            <input ref={fileRef} type="file" multiple hidden accept=".txt,.md,.csv,.json,.html,.htm,text/*" onChange={(e) => onFiles(e.target.files)} />
            <input ref={courseRef} type="file" hidden accept=".json,application/json" onChange={(e) => onCourseFile(e.target.files)} />
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <button className="btn border-0 px-0" onClick={() => setView("list")}>
            <ArrowLeft size={16} /> Voltar
          </button>
          <p className="muted text-sm">
            {view === "sites"
              ? "Cole links de sites ou vídeos do YouTube (um por linha). Eles serão enviados à IA como referências."
              : "Cole o texto abaixo para gerar seus cursos com base nele."}
          </p>
          <textarea
            className="input min-h-48 font-mono"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={view === "sites" ? "https://..." : "Cole aqui..."}
            autoFocus
          />
          <div className="flex justify-end">
            <button
              className="btn btn-primary"
              disabled={!draft.trim()}
              onClick={() =>
                view === "sites"
                  ? saveSites()
                  : add([{ kind: "text", title: draft.trim().split("\n")[0].slice(0, 80), content: draft.slice(0, MAX) }])
              }
            >
              Salvar fonte
            </button>
          </div>
        </div>
      )}
      {message && <p className="mt-4 text-sm text-violet-600 dark:text-violet-400" role="status">{message}</p>}
    </Modal>
  );
}
