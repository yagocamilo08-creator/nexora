import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it } from "vitest";
import type { Activity } from "../src/domain";
import { readActivity, recordReview, saveGoal, writeActivity } from "../src/lib/activity";
import { addDays, today } from "../src/lib/days";
import * as storage from "../src/lib/storage";
import { isMet, mergeActivity, streak } from "../src/modules/streak";
import { useCourse } from "../src/stores/course";
import { makeCourse, makeLesson } from "./fixtures";

const T = "2027-01-03";
/** "x" = dia cumprido, "." = dia sem estudo; o último é hoje. */
const days = (pattern: string): Activity =>
  Object.fromEntries([...pattern].flatMap((c, i) => (c === "x" ? [[addDays(T, i - pattern.length + 1), { lessons: 1, review: false, goal: 1 }]] : [])));

beforeEach(() => localStorage.clear());

describe("sequência de dias", () => {
  it.each([
    ["", 0],
    ["x", 1],
    ["xxx.", 3], // hoje ainda não cumprido não quebra
    ["xx.x", 3], // a folga não soma
    ["xx..", 2], // ontem foi folga
    ["xx..x", 1], // dois dias perdidos seguidos quebram
    ["x.xxxxx.x", 1], // nova falta 6 dias depois da folga
    ["x.xxxxxx.x", 8], // nova falta 7 dias depois da folga
  ])("%s → %i", (pattern, expected) => expect(streak(days(pattern), T).days).toBe(expected));

  it("avisa que ontem foi folga", () => {
    expect(streak(days("xx.."), T).restedYesterday).toBe(true);
    expect(streak(days("xx"), T).restedYesterday).toBe(false);
  });
});

describe("meta diária", () => {
  it("conta só a primeira conclusão de cada aula", async () => {
    useCourse.setState({ course: makeCourse("c", [makeLesson("1"), makeLesson("2")]) });
    saveGoal(2);
    await useCourse.getState().completeLesson("1");
    await useCourse.getState().completeLesson("1");
    expect(readActivity()[today()].lessons).toBe(1);
    expect(isMet(readActivity()[today()])).toBe(false);
    await useCourse.getState().completeLesson("2");
    expect(isMet(readActivity()[today()])).toBe(true);
  });

  it("a revisão completa cumpre o dia, e mudar a meta não altera dias passados", () => {
    writeActivity({ [addDays(today(), -1)]: { lessons: 1, review: false, goal: 1 } });
    saveGoal(3);
    recordReview();
    expect(streak(readActivity(), today()).days).toBe(2);
  });

  it("dados corrompidos não derrubam a tela", () => {
    localStorage.setItem("nexora.activity", "{quebrado");
    expect(readActivity()).toEqual({});
  });
});

describe("backup da sequência", () => {
  it("vai só no backup completo; mesclar nunca perde dias e substituir respeita backups sem sequência", async () => {
    writeActivity(days("xx"));
    const full = await storage.exportBackup();
    expect(full.activity).toEqual(days("xx"));
    const single = await storage.exportBackup([]);
    expect(single.activity).toBeUndefined();

    writeActivity(days("x..."));
    await storage.importBackup(full, "merge");
    expect(readActivity()).toEqual(mergeActivity(days("x..."), days("xx")));
    await storage.importBackup(single, "replace");
    expect(Object.keys(readActivity())).toHaveLength(3);
    await storage.importBackup(full, "replace");
    expect(readActivity()).toEqual(days("xx"));
  });
});
