import { emptyVideoSlots, SCHEMA_VERSION, type Course, type Exercise, type Lesson } from "../src/domain";

export const makeLesson = (id: string, extra: Partial<Lesson> = {}): Lesson => ({
  id, title: `Aula ${id}`, description: "", pills: [], videoQuery: "", videos: emptyVideoSlots(),
  exercises: [], completed: false, lastPillIndex: 0, ...extra,
});

export const makeExercise = (id: string, extra: Partial<Exercise> = {}): Exercise => ({
  id, question: `Questão ${id}`, options: ["certa", "errada"], correctIndex: 0, explanation: "porque sim", answeredIndex: null, ...extra,
});

export const makeCourse = (id: string, lessons: Lesson[], extra: Partial<Course> = {}): Course => ({
  schemaVersion: SCHEMA_VERSION, id, title: `Curso ${id}`, subject: "x", description: "", level: "iniciante",
  depthMode: "automatic", sources: [], modules: [{ id: `m-${id}`, title: "M", description: "", lessons }],
  createdAt: "2026-01-01", updatedAt: "2026-01-01", ...extra,
});
