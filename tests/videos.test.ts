import { describe, expect, it } from "vitest";
import { emptyVideoSlots } from "../src/domain";
import { applyResults, refreshablePositions, toggleProtection, markUnavailable } from "../src/modules/videos";

const v = (id: string) => ({ youtubeId: id, title: `t-${id}`, channel: "c" });

describe("regras de vídeos", () => {
  it("primeira busca preenche as 4 posições e protege a 1", () => {
    const slots = applyResults(emptyVideoSlots(), [v("a"), v("b"), v("c"), v("d")]);
    expect(slots.map((s) => s.youtubeId)).toEqual(["a", "b", "c", "d"]);
    expect(slots[0].protected).toBe(true);
    expect(slots.slice(1).every((s) => !s.protected)).toBe(true);
  });

  it("nunca substitui o vídeo 1", () => {
    const filled = applyResults(emptyVideoSlots(), [v("a"), v("b"), v("c"), v("d")]);
    expect(refreshablePositions(filled)).toEqual([2, 3, 4]);
    const after = applyResults(filled, [v("x"), v("y"), v("z")]);
    expect(after[0].youtubeId).toBe("a");
  });

  it("não permite desproteger o vídeo 1", () => {
    const filled = applyResults(emptyVideoSlots(), [v("a")]);
    expect(toggleProtection(filled, 1)[0].protected).toBe(true);
  });

  it("atualiza somente posições desprotegidas", () => {
    let slots = applyResults(emptyVideoSlots(), [v("a"), v("b"), v("c"), v("d")]);
    slots = toggleProtection(slots, 3);
    expect(refreshablePositions(slots)).toEqual([2, 4]);
    slots = applyResults(slots, [v("x"), v("y")]);
    expect(slots.map((s) => s.youtubeId)).toEqual(["a", "x", "c", "y"]);
  });

  it("mantém o vídeo antigo se faltar resultado", () => {
    const slots = applyResults(emptyVideoSlots(), [v("a"), v("b"), v("c"), v("d")]);
    const after = applyResults(slots, [v("x")]);
    expect(after.map((s) => s.youtubeId)).toEqual(["a", "x", "c", "d"]);
  });

  it("marca indisponível sem apagar", () => {
    const slots = markUnavailable(applyResults(emptyVideoSlots(), [v("a"), v("b")]), ["a"]);
    expect(slots[0]).toMatchObject({ youtubeId: "a", available: false, protected: true });
  });
});
