import "fake-indexeddb/auto";
import { describe, expect, it } from "vitest";
import { emptyVideoSlots, SCHEMA_VERSION, type Course } from "../src/domain";
import * as storage from "../src/lib/storage";

const course = (id: string, updatedAt: string): Course => ({
  schemaVersion: SCHEMA_VERSION,
  id,
  title: `Curso ${id}`,
  subject: "x",
  description: "",
  level: "iniciante",
  depthMode: "automatic",
  sources: [],
  modules: [{ id: "m", title: "M", description: "", lessons: [{
    id: `l-${id}`, title: "A", description: "", pills: [], videoQuery: "", videos: emptyVideoSlots(),
    exercises: [], completed: false, lastPillIndex: 0,
  }] }],
  createdAt: updatedAt,
  updatedAt,
});

describe("backup", () => {
  it("exporta, mescla mantendo a versão mais nova e substitui", async () => {
    await storage.saveCourse(course("a", "2026-01-02"));
    await storage.saveNote("l-a", "minha nota");
    const backup = JSON.parse(JSON.stringify(await storage.exportBackup()));
    expect(backup.notes).toEqual({ "l-a": "minha nota" });

    await storage.saveCourse({ ...course("a", "2026-01-05"), title: "Editado" });
    backup.courses.push(course("b", "2026-01-01"));
    expect(await storage.importBackup(backup, "merge")).toEqual({ added: 1, updated: 0, skipped: 1 });
    expect((await storage.getCourse("a"))?.title).toBe("Editado");

    await storage.importBackup({ ...backup, courses: [course("c", "2026-01-01")], notes: {} }, "replace");
    expect((await storage.listCourses()).map((c) => c.id)).toEqual(["c"]);
    expect(await storage.getNote("l-a")).toBe("");
  });

  it("rejeita arquivo inválido", async () => {
    await expect(storage.importBackup({ foo: 1 }, "merge")).rejects.toThrow("inválido");
  });
});
