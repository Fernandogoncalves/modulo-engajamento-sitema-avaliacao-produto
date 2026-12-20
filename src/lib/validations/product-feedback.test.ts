import { describe, expect, it } from "vitest";
import { productFeedbackSchema } from "./product-feedback";

const base = { productId: "prod_1", score: 4, comment: "Muito bom" };

describe("productFeedbackSchema", () => {
  it.each([1, 5])("aceita nota %s", (score) => {
    expect(productFeedbackSchema.parse({ ...base, score }).score).toBe(score);
  });

  it.each([0, 6, 2.5])("rejeita nota %s", (score) => {
    expect(() => productFeedbackSchema.parse({ ...base, score })).toThrow();
  });

  it("rejeita nota enviada como texto", () => {
    expect(() =>
      productFeedbackSchema.parse({ ...base, score: "4" }),
    ).toThrow();
  });

  it("exige comentário, inclusive quando é só espaços", () => {
    expect(() =>
      productFeedbackSchema.parse({ ...base, comment: "" }),
    ).toThrow();
    expect(() =>
      productFeedbackSchema.parse({ ...base, comment: "   " }),
    ).toThrow();
    expect(() =>
      productFeedbackSchema.parse({ ...base, comment: undefined }),
    ).toThrow();
  });

  it("remove espaços das pontas do comentário", () => {
    expect(
      productFeedbackSchema.parse({ ...base, comment: "  ok  " }).comment,
    ).toBe("ok");
  });

  it("aceita 500 caracteres com emoji, contando por caractere", () => {
    const comment = "😀".repeat(500);
    expect(productFeedbackSchema.parse({ ...base, comment }).comment).toBe(
      comment,
    );
  });

  it("rejeita 501 caracteres", () => {
    expect(() =>
      productFeedbackSchema.parse({ ...base, comment: "a".repeat(501) }),
    ).toThrow();
  });

  it("rejeita productId vazio ou com caractere de controle", () => {
    expect(() =>
      productFeedbackSchema.parse({ ...base, productId: "" }),
    ).toThrow();
    expect(() =>
      productFeedbackSchema.parse({ ...base, productId: "a\u0007b" }),
    ).toThrow();
  });
});
