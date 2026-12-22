import "fake-indexeddb/auto";
import { describe, expect, it } from "vitest";
import { addDays, today } from "../src/lib/days";
import * as storage from "../src/lib/storage";
import { answerInLesson, answerInReview, dueReviews, isDue, resetAnswers } from "../src/modules/review";
import { useCourse } from "../src/stores/course";
import { makeCourse, makeExercise, makeLesson } from "./fixtures";

const D = "2026-12-30"; // atravessa a virada do ano

describe("dias", () => {
  it("usa o dia do aparelho e atravessa meses e anos", () => {
    expect(today(new Date(2026, 0, 5, 23, 59))).toBe("2026-01-05");
    expect(addDays("2026-12-30", 3)).toBe("2027-01-02");
  });
});

describe("revisão espaçada", () => {
  it("a questão errada volta em 1, 3 e 7 dias e depois sai", () => {
    const e = makeExercise("e");
    answerInLesson(e, 1, D);
    expect(isDue(e, D)).toBe(false);
    expect(e.review?.due).toBe("2026-12-31");
    answerInReview(e, true, "2026-12-31");
    expect(e.review?.due).toBe("2027-01-03");
    answerInReview(e, true, "2027-01-03");
    expect(e.review?.due).toBe("2027-01-10");
    answerInReview(e, true, "2027-01-10");
    expect(e.review).toBeNull();
    expect(isDue(e, "2027-06-01")).toBe(false); // a resposta errada na aula não a traz de volta
  });

  it("errar na revisão volta para 1 dia, e atraso não perde a questão", () => {
    const e = makeExercise("e", { review: { stage: 2, due: D } });
    expect(isDue(e, addDays(D, 30))).toBe(true);
    answerInReview(e, false, D);
    expect(e.review).toEqual({ stage: 0, due: addDays(D, 1) });
  });

  it("acertar de primeira não agenda; refazer não perde nem adianta a agenda", () => {
    const right = makeExercise("a");
    answerInLesson(right, 0, D);
    expect(right.review).toBeUndefined();

    const wrong = makeExercise("b");
    answerInLesson(wrong, 1, D);
    resetAnswers([right, wrong], D);
    answerInLesson(wrong, 0, D);
    expect(wrong.review).toEqual({ stage: 0, due: addDays(D, 1) });
  });

  it("erros salvos antes da revisão existir entram hoje, mesmo depois de refazer", () => {
    const old = makeExercise("e", { answeredIndex: 1 });
    const courses = [makeCourse("c", [makeLesson("l", { exercises: [old, makeExercise("f", { answeredIndex: 0 })] })])];
    expect(dueReviews(courses, D).map((r) => r.exercise.id)).toEqual(["e"]);
    resetAnswers([old], D);
    expect(isDue(old, D)).toBe(true);
  });

  it("salva a revisão sem que o curso aberto na memória a apague", async () => {
    const course = makeCourse("c", [makeLesson("l", { exercises: [makeExercise("e", { review: { stage: 0, due: D } })] })], { studiedAt: "2026-01-01" });
    await storage.saveCourse(course);
    useCourse.setState({ course });
    await useCourse.getState().reviewExercise(dueReviews([course], D)[0], (e) => answerInReview(e, true, D));
    await useCourse.getState().updateLesson("l", (l) => (l.lastPillIndex = 1));
    const saved = await storage.getCourse("c");
    expect(saved?.modules[0].lessons[0].exercises[0].review?.stage).toBe(1);
  });
});
