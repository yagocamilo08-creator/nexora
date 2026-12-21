// Tela 2.1 — quatro vídeos relacionados. Vídeo 1 é fixo; 2 a 4 podem ser protegidos individualmente.
import { useEffect, useState } from "react";
import { AlertTriangle, ExternalLink, Loader2, Lock, LockOpen, RefreshCw } from "lucide-react";
import type { Lesson } from "../domain";
import { errorMessage } from "../lib/api";
import { refreshablePositions, toggleProtection } from "../modules/videos";
import { busyKey, useCourse } from "../stores/course";
import { Modal } from "./Modal";

export function VideoPanel({ lesson, open, onClose }: { lesson: Lesson; open: boolean; onClose: () => void }) {
  const { searchVideos, updateLesson, busy } = useCourse();
  const [playing, setPlaying] = useState(1);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState("");
  const loading = busy[busyKey(lesson.id, "videos")];
  const empty = lesson.videos.every((v) => !v.youtubeId);
  const refreshable = refreshablePositions(lesson.videos).filter((p) => p !== 1);

  const search = () => {
    setError("");
    setConfirming(false);
    searchVideos(lesson.id).catch((e) => setError(errorMessage(e)));
  };

  // Primeira abertura: busca os quatro vídeos automaticamente.
  useEffect(() => {
    if (open && empty && !loading) search();
    if (open) setPlaying(1);
  }, [open, lesson.id]);

  const current = lesson.videos.find((v) => v.position === playing);

  return (
    <Modal open={open} onClose={onClose} title={`Vídeos · ${lesson.title}`} wide>
      {empty ? (
        <div className="grid aspect-video place-items-center rounded-xl bg-slate-100 dark:bg-slate-800">
          {loading ? (
            <span className="muted flex items-center gap-2"><Loader2 className="animate-spin" size={18} /> Buscando vídeos...</span>
          ) : (
            <button className="btn" onClick={search}><RefreshCw size={16} /> Buscar vídeos</button>
          )}
        </div>
      ) : (
        <>
          {current?.youtubeId && current.available ? (
            <iframe
              key={current.youtubeId}
              className="aspect-video w-full rounded-xl bg-black"
              src={`https://www.youtube-nocookie.com/embed/${current.youtubeId}`}
              title={current.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          ) : (
            <div className="grid aspect-video place-items-center gap-2 rounded-xl bg-slate-100 p-6 text-center dark:bg-slate-800">
              <div>
                <AlertTriangle className="mx-auto text-amber-500" />
                <p className="mt-2 text-sm">Este vídeo está indisponível (removido, privado ou sem incorporação). O registro foi mantido.</p>
                {current?.youtubeId && (
                  <a className="btn mt-3" href={`https://www.youtube.com/watch?v=${current.youtubeId}`} target="_blank" rel="noreferrer">
                    Abrir no YouTube <ExternalLink size={14} />
                  </a>
                )}
              </div>
            </div>
          )}
          {current && <p className="mt-2 text-sm font-medium">{current.title} <span className="muted font-normal">· {current.channel}</span></p>}

          <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold">Mais vídeos relacionados</h3>
            {confirming ? (
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span>Atualizar {refreshable.length} vídeo(s) desprotegido(s)?</span>
                <button className="btn btn-primary py-1" onClick={search}>Sim</button>
                <button className="btn py-1" onClick={() => setConfirming(false)}>Não</button>
              </div>
            ) : (
              <button
                className="btn"
                disabled={loading || refreshable.length === 0}
                onClick={() => setConfirming(true)}
                title={refreshable.length === 0 ? "Todos os vídeos estão protegidos" : "Buscar novos vídeos para as posições desprotegidas"}
              >
                {loading ? <Loader2 className="animate-spin" size={16} /> : <RefreshCw size={16} />} Atualizar lista
              </button>
            )}
          </div>

          <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {lesson.videos.map((v) => (
              <li key={v.position} className={`relative overflow-hidden rounded-xl border-2 ${playing === v.position ? "border-violet-500" : "border-transparent"}`}>
                <button className="block w-full text-left" onClick={() => setPlaying(v.position)} disabled={!v.youtubeId}>
                  {v.youtubeId ? (
                    <img src={`https://i.ytimg.com/vi/${v.youtubeId}/mqdefault.jpg`} alt="" className={`aspect-video w-full object-cover ${v.available ? "" : "opacity-40 grayscale"}`} />
                  ) : (
                    <div className="aspect-video w-full bg-slate-100 dark:bg-slate-800" />
                  )}
                  <span className="block truncate bg-white px-2 py-1.5 text-xs dark:bg-slate-900">
                    {v.position === 1 ? "Principal · " : `Vídeo ${v.position} · `}
                    {v.title || "Vazio"}
                  </span>
                </button>
                <button
                  className={`absolute top-1.5 right-1.5 grid h-7 w-7 place-items-center rounded-full ${v.protected ? "bg-violet-600 text-white" : "bg-white/90 text-slate-700"} disabled:cursor-default`}
                  disabled={v.position === 1}
                  onClick={() => updateLesson(lesson.id, (l) => void (l.videos = toggleProtection(l.videos, v.position)))}
                  aria-pressed={v.protected}
                  aria-label={v.position === 1 ? "Vídeo principal (sempre protegido)" : v.protected ? `Desproteger vídeo ${v.position}` : `Proteger vídeo ${v.position}`}
                  title={v.position === 1 ? "O vídeo principal é fixo" : v.protected ? "Protegido: não será trocado" : "Desprotegido: pode ser trocado"}
                >
                  {v.protected ? <Lock size={13} /> : <LockOpen size={13} />}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
      {error && <p className="mt-3 text-sm text-red-600 dark:text-red-400">{error}</p>}
    </Modal>
  );
}
