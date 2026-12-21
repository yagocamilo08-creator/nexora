import "fake-indexeddb/auto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { emptyVideoSlots, SCHEMA_VERSION, type Course } from "../src/domain";
import { useCourse } from "../src/stores/course";

const course = (): Course => ({
  schemaVersion: SCHEMA_VERSION,
  id: "c",
  title: "Curso",
  subject: "matemática",
  description: "",
  level: "iniciante",
  depthMode: "automatic",
  sources: [],
  modules: [{ id: "m", title: "M", description: "", lessons: [{
    id: "l", title: "Regra de três", description: "", pills: [], videoQuery: "", videos: emptyVideoSlots(),
    exercises: [], completed: false, lastPillIndex: 0,
  }] }],
  createdAt: "2026-01-01",
  updatedAt: "2026-01-01",
});

const lesson = () => useCourse.getState().course!.modules[0].lessons[0];
const videos = ["a", "b", "c", "d"].map((id) => ({ youtubeId: id, title: id, channel: "c" }));

describe("operações da aula", () => {
  beforeEach(() => useCourse.setState({ course: course(), busy: {} }));
  afterEach(() => vi.unstubAllGlobals());

  it("busca vídeos enquanto a IA ainda escreve a aula, sem perder nenhum dos dois", async () => {
    let finishLesson!: (r: Response) => void;
    const fetchMock = vi.fn((path: string) =>
      path === "/api/ai/lesson"
        ? new Promise<Response>((resolve) => (finishLesson = resolve))
        : Promise.resolve(Response.json({ videos, unavailableIds: [] })),
    );
    vi.stubGlobal("fetch", fetchMock);

    const generating = useCourse.getState().generateLesson("l");
    await useCourse.getState().searchVideos("l");
    expect(lesson().videos.map((v) => v.youtubeId)).toEqual(["a", "b", "c", "d"]);

    // a mesma operação continua sem poder rodar em dobro
    await useCourse.getState().generateLesson("l");
    expect(fetchMock.mock.calls.filter(([p]) => p === "/api/ai/lesson")).toHaveLength(1);

    finishLesson(Response.json({
      pills: [{ title: "P", content: "texto", examples: [], summary: "resumo" }],
      videoQuery: "regra de três",
    }));
    await generating;
    expect(lesson().pills).toHaveLength(1);
    expect(lesson().videos[0].youtubeId).toBe("a");
  });

  it("avisa quando a busca não encontra nenhum vídeo", async () => {
    vi.stubGlobal("fetch", () => Promise.resolve(Response.json({ videos: [], unavailableIds: [] })));
    await expect(useCourse.getState().searchVideos("l")).rejects.toThrow("Nenhum vídeo encontrado");
  });
});
