// Regras dos 4 vídeos de cada aula. Funções puras: a UI só chama estas regras.
// Invariante: a posição 1 (vídeo principal) é sempre protegida e nunca substituída depois de preenchida.
import type { VideoSlot } from "../domain";
import type { YoutubeVideo } from "../../shared/schemas";

/** Posições que podem receber novos vídeos numa atualização. */
export function refreshablePositions(slots: VideoSlot[]): number[] {
  return slots
    .filter((s) => (s.position === 1 ? s.youtubeId === null : !s.protected))
    .map((s) => s.position);
}

/** Aplica resultados de busca somente às posições atualizáveis, na ordem. */
export function applyResults(slots: VideoSlot[], videos: YoutubeVideo[]): VideoSlot[] {
  const targets = refreshablePositions(slots);
  const queue = [...videos];
  return slots.map((slot) => {
    if (!targets.includes(slot.position)) return slot;
    const video = queue.shift();
    if (!video) return slot; // sem resultado suficiente: mantém o que havia
    return {
      ...slot,
      youtubeId: video.youtubeId,
      title: video.title,
      channel: video.channel,
      available: true,
      protected: slot.position === 1 ? true : slot.protected,
    };
  });
}

/** Alterna a proteção de um vídeo (2 a 4). A posição 1 não pode ser desprotegida. */
export function toggleProtection(slots: VideoSlot[], position: number): VideoSlot[] {
  if (position === 1) return slots;
  return slots.map((s) => (s.position === position ? { ...s, protected: !s.protected } : s));
}

/** Marca vídeos removidos/privados/sem incorporação sem apagar o registro salvo. */
export function markUnavailable(slots: VideoSlot[], unavailableIds: string[]): VideoSlot[] {
  if (!unavailableIds.length) return slots;
  return slots.map((s) =>
    s.youtubeId && unavailableIds.includes(s.youtubeId) ? { ...s, available: false } : s,
  );
}

/** IDs já em uso, para que a busca não devolva vídeos repetidos. */
export const currentIds = (slots: VideoSlot[]) =>
  slots.map((s) => s.youtubeId).filter((id): id is string => !!id);
