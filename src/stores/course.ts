// Estado do curso aberto. Toda alteração passa por update(), que salva no dispositivo.
import { create } from "zustand";
import { exercisesSchema, lessonContentSchema, youtubeSearchResponseSchema } from "../../shared/schemas";
import { allLessons, newId, type Course, type Lesson } from "../domain";
import { post } from "../lib/api";
import * as storage from "../lib/storage";
import { applyResults, currentIds, markUnavailable, refreshablePositions } from "../modules/videos";

type Busy = "lesson" | "exercises" | "videos";

type State = {
  course: Course | null;
  notFound: boolean;
  busy: Record<string, Busy | undefined>; // lessonId -> operação em andamento
  load: (id: string) => Promise<void>;
  update: (fn: (c: Course) => void) => Promise<void>;
  updateLesson: (lessonId: string, fn: (l: Lesson) => void) => Promise<void>;
  generateLesson: (lessonId: string) => Promise<void>;
  generateExercises: (lessonId: string) => Promise<void>;
  searchVideos: (lessonId: string) => Promise<void>;
};

const findLesson = (c: Course, id: string) => allLessons(c).find((l) => l.id === id);

export const useCourse = create<State>((set, get) => {
  /** Executa uma operação longa por aula, impedindo chamadas duplicadas. */
  async function run(lessonId: string, kind: Busy, fn: () => Promise<void>) {
    if (get().busy[lessonId]) return;
    set((s) => ({ busy: { ...s.busy, [lessonId]: kind } }));
    try {
      await fn();
    } finally {
      set((s) => ({ busy: { ...s.busy, [lessonId]: undefined } }));
    }
  }

  return {
    course: null,
    notFound: false,
    busy: {},

    load: async (id) => {
      const course = (await storage.getCourse(id)) ?? null;
      set({ course, notFound: !course });
    },

    update: async (fn) => {
      const current = get().course;
      if (!current) return;
      const next = structuredClone(current);
      fn(next);
      next.updatedAt = new Date().toISOString();
      set({ course: next });
      await storage.saveCourse(next);
    },

    updateLesson: (lessonId, fn) =>
      get().update((c) => {
        const lesson = findLesson(c, lessonId);
        if (lesson) fn(lesson);
      }),

    generateLesson: (lessonId) =>
      run(lessonId, "lesson", async () => {
        const c = get().course!;
        const lesson = findLesson(c, lessonId)!;
        const result = await post(
          "/api/ai/lesson",
          {
            courseTitle: c.title,
            level: c.level,
            lessonTitle: lesson.title,
            lessonDescription: lesson.description,
            outlineTitles: allLessons(c).map((l) => l.title),
            sources: c.sources.map(({ kind, title, content }) => ({ kind, title, content })),
          },
          lessonContentSchema,
        );
        await get().updateLesson(lessonId, (l) => {
          l.pills = result.pills.map((p, order) => ({ ...p, id: newId(), order, completed: false }));
          l.videoQuery = result.videoQuery;
          l.lastPillIndex = 0;
        });
      }),

    generateExercises: (lessonId) =>
      run(lessonId, "exercises", async () => {
        const c = get().course!;
        const lesson = findLesson(c, lessonId)!;
        const pillsText = lesson.pills.map((p) => `## ${p.title}\n${p.content}`).join("\n\n");
        const result = await post(
          "/api/ai/exercises",
          { lessonTitle: lesson.title, level: c.level, pillsText: pillsText.slice(0, 40_000) },
          exercisesSchema,
        );
        await get().updateLesson(lessonId, (l) => {
          l.exercises = result.exercises.map((e) => ({ ...e, id: newId(), answeredIndex: null }));
        });
      }),

    searchVideos: (lessonId) =>
      run(lessonId, "videos", async () => {
        const c = get().course!;
        const lesson = findLesson(c, lessonId)!;
        const positions = refreshablePositions(lesson.videos);
        const result = await post(
          "/api/youtube/search",
          {
            query: lesson.videoQuery || `${c.subject} ${lesson.title}`,
            count: Math.max(1, positions.length),
            excludeIds: currentIds(lesson.videos),
            // verifica a disponibilidade dos vídeos que vão permanecer
            checkIds: lesson.videos
              .filter((s) => s.youtubeId && !positions.includes(s.position))
              .map((s) => s.youtubeId!),
          },
          youtubeSearchResponseSchema,
        );
        await get().updateLesson(lessonId, (l) => {
          const videos = positions.length ? applyResults(l.videos, result.videos) : l.videos;
          l.videos = markUnavailable(videos, result.unavailableIds);
        });
      }),
  };
});
