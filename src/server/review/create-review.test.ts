import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

type DbResult = {
  data: unknown;
  error: { code: string; message: string } | null;
};

const state: { payload: Record<string, unknown> | null; result: DbResult } = {
  payload: null,
  result: { data: null, error: null },
};

vi.mock("@/server/supabase", () => ({
  supabaseAdmin: {
    from: (table: string) => {
      expect(table).toBe("reviews");
      return {
        insert: (payload: Record<string, unknown>) => {
          state.payload = payload;
          return {
            select: () => ({
              single: async () => {
                if (state.result.error) {
                  return { data: null, error: state.result.error };
                }
                return {
                  data: {
                    id: payload.id,
                    product_id: payload.product_id,
                    rating: payload.rating,
                    comment: payload.comment,
                    created_at: "2026-12-19T10:00:00.000Z",
                  },
                  error: null,
                };
              },
            }),
          };
        },
      };
    },
  },
}));

import { createReview, ReviewAlreadyExistsError } from "./create-review";

const input = { productId: "p1", rating: 5, comment: null };

beforeEach(() => {
  state.payload = null;
  state.result = { data: null, error: null };
});

describe("createReview", () => {
  it("grava account_id vindo do parâmetro e id gerado pelo nanoid", async () => {
    const review = await createReview("acc_1", input);

    expect(state.payload).toMatchObject({
      account_id: "acc_1",
      product_id: "p1",
      rating: 5,
      comment: null,
    });
    expect(String(state.payload?.id)).toMatch(/^[\w-]{21}$/);
    expect(review.id).toBe(state.payload?.id);
  });

  it("mapeia o registro salvo para camelCase", async () => {
    const review = await createReview("acc_1", input);

    expect(review).toEqual({
      id: state.payload?.id,
      productId: "p1",
      rating: 5,
      comment: null,
      createdAt: "2026-12-19T10:00:00.000Z",
    });
  });

  it("lança ReviewAlreadyExistsError quando o erro do banco é 23505", async () => {
    state.result = {
      data: null,
      error: { code: "23505", message: "duplicate key" },
    };

    await expect(createReview("acc_1", input)).rejects.toBeInstanceOf(
      ReviewAlreadyExistsError,
    );
  });

  it("lança Error genérico para outros erros do banco", async () => {
    state.result = { data: null, error: { code: "XX000", message: "boom" } };

    const promise = createReview("acc_1", input);
    await expect(promise).rejects.toThrow("Falha ao salvar a avaliação");
    await expect(promise).rejects.not.toBeInstanceOf(ReviewAlreadyExistsError);
  });
});
