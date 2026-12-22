// Modelo de dados salvo no dispositivo. O schema Zod é usado também para validar backups importados.
import { z } from "zod";
import { levelSchema, sourceSchema } from "../shared/schemas";

export const SCHEMA_VERSION = 1;

export const videoSlotSchema = z.object({
  position: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]),
  youtubeId: z.string().nullable(),
  title: z.string(),
  channel: z.string().default(""),
  protected: z.boolean(),
  available: z.boolean(),
});
export type VideoSlot = z.infer<typeof videoSlotSchema>;

export const pillSchema = z.object({
  id: z.string(),
  title: z.string(),
  content: z.string(),
  examples: z.array(z.string()),
  summary: z.string(),
  completed: z.boolean(),
  order: z.number(),
});
export type Pill = z.infer<typeof pillSchema>;

export const exerciseSchema = z.object({
  id: z.string(),
  question: z.string(),
  options: z.array(z.string()),
  correctIndex: z.number().int(),
  explanation: z.string(),
  answeredIndex: z.number().int().nullable(),
  // Agenda de revisão (modules/review.ts). ausente = nunca agendada; null = já revisada até o fim.
  review: z.object({ stage: z.number().int().min(0), due: z.string() }).nullable().optional(),
});
export type Exercise = z.infer<typeof exerciseSchema>;

export const lessonSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  pills: z.array(pillSchema),
  videoQuery: z.string().default(""),
  videos: z.array(videoSlotSchema),
  exercises: z.array(exerciseSchema),
  completed: z.boolean(),
  lastPillIndex: z.number().int().min(0),
});
export type Lesson = z.infer<typeof lessonSchema>;

export const moduleSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  lessons: z.array(lessonSchema),
});
export type Module = z.infer<typeof moduleSchema>;

export const courseSchema = z.object({
  schemaVersion: z.literal(SCHEMA_VERSION),
  id: z.string(),
  title: z.string(),
  subject: z.string(),
  description: z.string(),
  level: levelSchema,
  depthMode: z.enum(["automatic", "manual"]),
  targetLessons: z.number().int().optional(),
  sources: z.array(sourceSchema).default([]),
  modules: z.array(moduleSchema),
  lastLessonId: z.string().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
  studiedAt: z.string().optional(), // última mudança feita na tela do curso (a revisão não conta)
});
export type Course = z.infer<typeof courseSchema>;

/** Um dia de estudo: aulas concluídas, revisão completa e a meta que valia naquele dia. */
export const studyDaySchema = z.object({ lessons: z.number().int().min(0), review: z.boolean(), goal: z.number().int().min(1) });
export type StudyDay = z.infer<typeof studyDaySchema>;
export const activitySchema = z.record(z.string().regex(/^\d{4}-\d{2}-\d{2}$/), studyDaySchema); // chave = AAAA-MM-DD
export type Activity = z.infer<typeof activitySchema>;

export const backupSchema = z.object({
  app: z.literal("nexora"),
  schemaVersion: z.literal(SCHEMA_VERSION),
  exportedAt: z.string(),
  courses: z.array(courseSchema),
  notes: z.record(z.string(), z.string()).default({}),
  activity: activitySchema.optional(), // só no backup completo
});
export type Backup = z.infer<typeof backupSchema>;

export const newId = () => crypto.randomUUID();

export const allLessons = (c: Course) => c.modules.flatMap((m) => m.lessons);

/** Progresso do curso em % (aulas concluídas / total). */
export function courseProgress(c: Course): number {
  const lessons = allLessons(c);
  if (!lessons.length) return 0;
  return Math.round((lessons.filter((l) => l.completed).length / lessons.length) * 100);
}

export function score(exercises: Exercise[]) {
  const answered = exercises.filter((e) => e.answeredIndex !== null);
  return { total: exercises.length, answered: answered.length, correct: answered.filter((e) => e.answeredIndex === e.correctIndex).length };
}

/** Aula para continuar: `fromId` se inacabada, senão a próxima inacabada (dando a volta). undefined = curso concluído. */
export function nextLesson(c: Course, fromId = c.lastLessonId): Lesson | undefined {
  const lessons = allLessons(c);
  const from = Math.max(0, lessons.findIndex((l) => l.id === fromId));
  return [...lessons.slice(from), ...lessons.slice(0, from)].find((l) => !l.completed);
}

/** Curso inacabado estudado por último, com a aula em que continuar. */
export function continueFrom(courses: Course[]): { course: Course; lesson: Lesson } | null {
  const when = (c: Course) => c.studiedAt ?? c.updatedAt;
  for (const course of [...courses].sort((a, b) => when(b).localeCompare(when(a)))) {
    const lesson = nextLesson(course);
    if (lesson) return { course, lesson };
  }
  return null;
}

export const emptyVideoSlots = (): VideoSlot[] =>
  ([1, 2, 3, 4] as const).map((position) => ({
    position,
    youtubeId: null,
    title: "",
    channel: "",
    protected: position === 1,
    available: true,
  }));
