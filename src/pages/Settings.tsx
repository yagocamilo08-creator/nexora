// Configurações: tema, backup (exportar/importar) e gestão dos cursos salvos.
import { useEffect, useRef, useState } from "react";
import { Download, ImagePlus, Moon, Sun, Trash2, Upload } from "lucide-react";
import { Avatar } from "../components/layout/Topbar";
import type { Course } from "../domain";
import { GOALS, readGoal, saveGoal } from "../lib/activity";
import { errorMessage } from "../lib/api";
import * as storage from "../lib/storage";
import { useTheme } from "../stores/theme";
import { useProfile } from "../stores/profile";

export function Settings() {
  const { theme, toggle } = useTheme();
  const { name, setName, photo, setPhoto, removePhoto } = useProfile();
  const photoRef = useRef<HTMLInputElement>(null);
  const [photoError, setPhotoError] = useState("");
  const [goal, setGoal] = useState(readGoal);
  const [courses, setCourses] = useState<Course[]>([]);
  const [mode, setMode] = useState<"merge" | "replace">("merge");
  const [message, setMessage] = useState("");
  const [health, setHealth] = useState<{ ai: boolean; aiProviders?: string[]; youtube: boolean } | null>(null);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [confirmingReplace, setConfirmingReplace] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const refresh = () => storage.listCourses().then(setCourses);
  useEffect(() => {
    refresh();
    fetch("/api/health").then((r) => (r.ok ? r.json() : null)).then(setHealth).catch(() => setHealth(null));
  }, []);

  async function exportAll() {
    storage.downloadJson(await storage.exportBackup(), `nexora-backup-${new Date().toISOString().slice(0, 10)}.json`);
  }

  async function onImport(files: FileList | null) {
    const f = files?.[0];
    if (!f) return;
    try {
      const r = await storage.importBackup(JSON.parse(await f.text()), mode);
      setMessage(`Backup importado: ${r.added} novo(s), ${r.updated} atualizado(s), ${r.skipped} ignorado(s) por já existirem em versão igual ou mais nova.`);
      refresh();
    } catch (e) {
      setMessage(errorMessage(e));
    }
    if (fileRef.current) fileRef.current.value = "";
  }

  async function remove(c: Course) {
    await storage.deleteCourse(c.id);
    setConfirmingId(null);
    refresh();
  }

  function pickBackup() {
    if (mode === "replace") setConfirmingReplace(true);
    else fileRef.current?.click();
  }

  const status = (ok: boolean | undefined) => (ok ? "configurado" : "não configurado");

  return (
    <main className="mx-auto max-w-3xl space-y-6 py-8">
      <h1 className="text-2xl font-bold">Configurações</h1>

      <section className="card p-5">
        <h2 className="font-semibold">Perfil</h2>
        <div className="mt-3 flex flex-wrap items-center gap-4">
          <Avatar size={72} />
          <div className="flex flex-wrap gap-2">
            <button className="btn" onClick={() => photoRef.current?.click()}>
              <ImagePlus size={16} /> {photo ? "Trocar foto" : "Escolher foto"}
            </button>
            {photo && (
              <button className="btn" onClick={() => { removePhoto(); setPhotoError(""); }}>
                <Trash2 size={16} /> Remover
              </button>
            )}
          </div>
          <input
            ref={photoRef}
            type="file"
            hidden
            accept="image/*"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (!f) return;
              try {
                await setPhoto(f);
                setPhotoError("");
              } catch (err) {
                setPhotoError(errorMessage(err));
              }
            }}
          />
        </div>
        {photoError && <p className="mt-2 text-sm text-red-600 dark:text-red-400" role="alert">{photoError}</p>}
        <label className="mt-4 block max-w-sm space-y-1.5">
          <span className="muted text-sm">Seu nome (usado na saudação da tela inicial e da NEXORA AI)</span>
          <input className="input" value={name} maxLength={40} onChange={(e) => setName(e.target.value)} placeholder="Como quer ser chamado?" />
        </label>
      </section>

      <section className="card p-5">
        <h2 className="font-semibold">Meta diária</h2>
        <p className="muted mt-1 text-sm">Cumpra a meta, ou faça a revisão do dia, para manter sua sequência. Você tem 1 dia de folga a cada 7.</p>
        <select className="input mt-3 w-auto" value={goal} onChange={(e) => { const n = Number(e.target.value); saveGoal(n); setGoal(n); }} aria-label="Meta diária">
          {GOALS.map((n) => <option key={n} value={n}>{n === 1 ? "1 aula por dia" : `${n} aulas por dia`}</option>)}
        </select>
      </section>

      <section className="card p-5">
        <h2 className="font-semibold">Aparência</h2>
        <button className="btn mt-3" onClick={toggle}>
          {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />} Usar tema {theme === "dark" ? "claro" : "escuro"}
        </button>
      </section>

      <section className="card p-5">
        <h2 className="font-semibold">Serviços</h2>
        <p className="muted mt-2 text-sm">
          {health
            ? `IA: ${health.aiProviders?.length ? health.aiProviders.join(" → ") : status(health.ai)} · YouTube: ${status(health.youtube)}. As chaves ficam só no servidor; se uma API estourar o limite, a próxima da fila é usada.`
            : "O servidor não está respondendo. Verifique sua conexão."}
        </p>
      </section>

      <section className="card p-5">
        <h2 className="font-semibold">Backup</h2>
        <p className="muted mt-1 text-sm">Seus cursos e sua sequência ficam só neste aparelho. Exporte um backup para guardá-los ou levá-los a outro aparelho.</p>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button className="btn" onClick={exportAll}><Download size={16} /> Exportar tudo</button>
          <select className="input w-auto" value={mode} onChange={(e) => setMode(e.target.value as "merge" | "replace")} aria-label="Modo de importação">
            <option value="merge">Mesclar com os atuais</option>
            <option value="replace">Substituir todos</option>
          </select>
          <button className="btn" onClick={pickBackup}><Upload size={16} /> Importar backup</button>
          <input ref={fileRef} type="file" hidden accept=".json,application/json" onChange={(e) => onImport(e.target.files)} />
        </div>
        {confirmingReplace && (
          <div role="alertdialog" aria-label="Confirmar substituição" className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-red-300 p-3 text-sm dark:border-red-800">
            <span className="flex-1">Substituir apaga TODOS os cursos e anotações atuais. Continuar?</span>
            <button className="btn" onClick={() => setConfirmingReplace(false)} autoFocus>Cancelar</button>
            <button
              className="btn bg-red-600 text-white hover:bg-red-700"
              onClick={() => {
                setConfirmingReplace(false);
                fileRef.current?.click();
              }}
            >
              Escolher arquivo
            </button>
          </div>
        )}
        {message && <p className="mt-3 text-sm text-blue-600 dark:text-blue-400" role="status">{message}</p>}
      </section>

      <section className="card p-5">
        <h2 className="font-semibold">Cursos salvos ({courses.length})</h2>
        <ul className="mt-3 divide-y divide-slate-200 dark:divide-slate-800">
          {courses.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5">
              <span className="min-w-0 flex-1 truncate text-sm">{c.title}</span>
              {confirmingId === c.id ? (
                <div role="alertdialog" aria-label={`Confirmar exclusão de ${c.title}`} className="flex shrink-0 items-center gap-2">
                  <span className="muted text-xs">Não pode ser desfeito.</span>
                  <button className="btn" onClick={() => setConfirmingId(null)} autoFocus>Cancelar</button>
                  <button className="btn bg-red-600 text-white hover:bg-red-700" onClick={() => remove(c)}>Excluir</button>
                </div>
              ) : (
                <button className="btn-icon h-8 w-8 border-0" onClick={() => setConfirmingId(c.id)} aria-label={`Excluir ${c.title}`}><Trash2 size={15} /></button>
              )}
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
