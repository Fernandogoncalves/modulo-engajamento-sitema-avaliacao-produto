import { describe, expect, it } from "vitest";
import { npsSchema } from "./nps";

describe("npsSchema", () => {
  it.each([0, 10])("aceita nota %s", (score) => {
    expect(npsSchema.parse({ score }).score).toBe(score);
  });

  it.each([11, -1, 7.5])("rejeita nota %s", (score) => {
    expect(() => npsSchema.parse({ score })).toThrow();
  });

  it("rejeita nota enviada como string", () => {
    expect(() => npsSchema.parse({ score: "7" })).toThrow();
  });

  it("comentário só com espaços vira null", () => {
    expect(npsSchema.parse({ score: 3, comment: "   " }).comment).toBeNull();
  });

  it("comentário ausente vira null", () => {
    expect(npsSchema.parse({ score: 3 }).comment).toBeNull();
  });

  it("aceita 500 caracteres com emoji, contando por caractere", () => {
    const text = "😀".repeat(500);
    expect(npsSchema.parse({ score: 3, comment: text }).comment).toBe(text);
  });

  it("rejeita 501 caracteres", () => {
    expect(() =>
      npsSchema.parse({ score: 3, comment: "a".repeat(501) }),
    ).toThrow();
  });
});
