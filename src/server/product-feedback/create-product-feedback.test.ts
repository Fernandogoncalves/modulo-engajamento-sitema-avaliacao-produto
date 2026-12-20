import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const db = vi.hoisted(() => ({
  payload: null as unknown,
  error: null as { code?: string; message: string } | null,
}));

vi.mock("@/server/supabase", () => ({
  supabaseAdmin: {
    from: (table: string) => {
      expect(table).toBe("products_feedbacks");
      return {
        insert(payload: unknown) {
          db.payload = payload;
          return {
            select() {
              return {
                single() {
                  if (db.error) {
                    return Promise.resolve({ data: null, error: db.error });
                  }
                  return Promise.resolve({
                    data: {
                      id: "fb_1",
                      product_id: "prod_1",
                      score: 4,
                      comment: "Muito bom",
                      created_at: "2026-12-19T10:00:00.000Z",
                    },
                    error: null,
                  });
                },
              };
            },
          };
        },
      };
    },
  },
}));

import {
  createProductFeedback,
  ProductNotFoundError,
} from "./create-product-feedback";

const input = { productId: "prod_1", score: 4, comment: "Muito bom" };

beforeEach(() => {
  db.payload = null;
  db.error = null;
});

describe("createProductFeedback", () => {
  it("grava o autor vindo do parâmetro e um id gerado", async () => {
    await createProductFeedback("acc_1", input);

    expect(db.payload).toMatchObject({
      product_id: "prod_1",
      score: 4,
      comment: "Muito bom",
      created_by: "acc_1",
    });
    expect((db.payload as { id: string }).id).toMatch(/^[\w-]{21}$/);
  });

  it("devolve o feedback em formato camelCase", async () => {
    const result = await createProductFeedback("acc_1", input);

    expect(result).toEqual({
      id: "fb_1",
      productId: "prod_1",
      score: 4,
      comment: "Muito bom",
      createdAt: "2026-12-19T10:00:00.000Z",
    });
  });

  it("lança ProductNotFoundError quando o produto não existe (violação de chave estrangeira)", async () => {
    db.error = { code: "23503", message: "fk" };

    await expect(createProductFeedback("acc_1", input)).rejects.toBeInstanceOf(
      ProductNotFoundError,
    );
  });

  it("lança Error comum para outras falhas do banco", async () => {
    db.error = { code: "XX000", message: "boom" };

    const failure = createProductFeedback("acc_1", input);
    await expect(failure).rejects.toThrow("Falha ao salvar o feedback");
    await expect(failure).rejects.not.toBeInstanceOf(ProductNotFoundError);
  });
});
