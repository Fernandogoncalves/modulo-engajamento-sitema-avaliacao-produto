import { describe, expect, it } from "vitest";
import { createReviewSchema } from "./review";

const base = { productId: "prod_1", rating: 4 };

describe("createReviewSchema", () => {
  it.each([0, 6, 4.5])("rejeita nota %s", (rating) => {
    expect(() => createReviewSchema.parse({ ...base, rating })).toThrow();
  });

  it.each([1, 5])("aceita nota %s", (rating) => {
    expect(createReviewSchema.parse({ ...base, rating }).rating).toBe(rating);
  });

  it("transforma comentário só com espaços em null", () => {
    expect(
      createReviewSchema.parse({ ...base, comment: "   " }).comment,
    ).toBeNull();
  });

  it("aceita comentário ausente como null", () => {
    expect(createReviewSchema.parse(base).comment).toBeNull();
  });

  it("rejeita comentário com mais de 1000 caracteres", () => {
    expect(() =>
      createReviewSchema.parse({ ...base, comment: "a".repeat(1001) }),
    ).toThrow();
  });

  it("rejeita productId vazio, longo demais ou com caractere de controle", () => {
    expect(() =>
      createReviewSchema.parse({ ...base, productId: "" }),
    ).toThrow();
    expect(() =>
      createReviewSchema.parse({ ...base, productId: "a".repeat(256) }),
    ).toThrow();
    expect(() =>
      createReviewSchema.parse({ ...base, productId: "a\u0007b" }),
    ).toThrow();
  });
});
