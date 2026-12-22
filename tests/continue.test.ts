import { describe, expect, it } from "vitest";
import { continueFrom, nextLesson } from "../src/domain";
import { makeCourse, makeLesson } from "./fixtures";

const done = { completed: true };

describe("continuar de onde parei", () => {
  it("volta para a última aula aberta se ela não foi concluída", () => {
    const c = makeCourse("a", [makeLesson("1"), makeLesson("2")], { lastLessonId: "2" });
    expect(nextLesson(c)?.id).toBe("2");
  });

  it("depois de concluir, vai para a próxima inacabada e só então volta às puladas", () => {
    const lessons = [makeLesson("1"), makeLesson("2", done), makeLesson("3", done), makeLesson("4")];
    expect(nextLesson(makeCourse("a", lessons), "2")?.id).toBe("4");
    lessons[3].completed = true;
    expect(nextLesson(makeCourse("a", lessons), "4")?.id).toBe("1");
    lessons[0].completed = true;
    expect(nextLesson(makeCourse("a", lessons), "4")).toBeUndefined();
  });

  it("escolhe o curso inacabado estudado por último, mesmo que outro tenha sido só revisado", () => {
    const courses = [
      makeCourse("revisado", [makeLesson("1")], { studiedAt: "2026-01-02", updatedAt: "2026-01-09" }),
      makeCourse("concluido", [makeLesson("2", done)], { studiedAt: "2026-01-08" }),
      makeCourse("atual", [makeLesson("3")], { studiedAt: "2026-01-05" }),
    ];
    expect(continueFrom(courses)?.course.id).toBe("atual");
    expect(continueFrom([])).toBeNull();
  });
});
