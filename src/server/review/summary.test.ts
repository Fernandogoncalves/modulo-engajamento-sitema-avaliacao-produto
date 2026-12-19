import { describe, expect, it } from "vitest";
import { computeSummary } from "./summary";

describe("computeSummary", () => {
  it("retorna average null sem avaliações", () => {
    expect(computeSummary([])).toEqual({ count: 0, average: null });
  });

  it("arredonda a média para uma casa decimal", () => {
    expect(computeSummary([5, 4, 4])).toEqual({ count: 3, average: 4.3 });
  });

  it("uma avaliação de nota 5 resulta em 5", () => {
    expect(computeSummary([5])).toEqual({ count: 1, average: 5 });
  });
});
