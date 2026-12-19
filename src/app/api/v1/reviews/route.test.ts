import { beforeEach, describe, expect, it, vi } from "vitest";

const { getSessionAccountIdMock, createReviewMock } = vi.hoisted(() => ({
  getSessionAccountIdMock: vi.fn(),
  createReviewMock: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/server/session", () => ({
  getSessionAccountId: getSessionAccountIdMock,
}));
vi.mock("@/server/review/create-review", () => {
  class ReviewAlreadyExistsError extends Error {
    constructor() {
      super("Você já avaliou este produto");
      this.name = "ReviewAlreadyExistsError";
    }
  }
  return { ReviewAlreadyExistsError, createReview: createReviewMock };
});

const { POST } = await import("./route");
const { ReviewAlreadyExistsError } = await import(
  "@/server/review/create-review"
);

const req = (body: unknown, raw?: string) =>
  new Request("http://x/api/v1/reviews", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: raw ?? JSON.stringify(body),
  });

const validBody = { productId: "prod_1", rating: 5, comment: "Ótimo" };

const createdReview = {
  id: "rev_1",
  productId: "prod_1",
  rating: 5,
  comment: "Ótimo",
  createdAt: "2026-12-19T10:00:00.000Z",
};

beforeEach(() => {
  getSessionAccountIdMock.mockReset();
  createReviewMock.mockReset();
  getSessionAccountIdMock.mockResolvedValue("acc_sessao");
});

describe("POST /api/v1/reviews", () => {
  it("401 sem sessão válida, sem gravar nada", async () => {
    getSessionAccountIdMock.mockResolvedValueOnce(null);

    const res = await POST(req(validBody));

    expect(res.status).toBe(401);
    expect(createReviewMock).not.toHaveBeenCalled();
  });

  it("400 para nota fora de 1 a 5, com issues no campo rating", async () => {
    const res = await POST(req({ ...validBody, rating: 6 }));

    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toBe("Dados inválidos");
    expect(body.issues.map((issue: { path: string }) => issue.path)).toContain(
      "rating",
    );
    expect(createReviewMock).not.toHaveBeenCalled();
  });

  it("400 para JSON malformado", async () => {
    const res = await POST(req(null, "{nao-json"));

    expect(res.status).toBe(400);
    expect(createReviewMock).not.toHaveBeenCalled();
  });

  it("201 com a avaliação criada, usando a autora da sessão", async () => {
    createReviewMock.mockResolvedValueOnce(createdReview);

    const res = await POST(req({ ...validBody, accountId: "acc_outro" }));

    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({ review: createdReview });
    expect(createReviewMock).toHaveBeenCalledWith("acc_sessao", {
      productId: "prod_1",
      rating: 5,
      comment: "Ótimo",
    });
  });

  it("409 quando a conta já avaliou o produto", async () => {
    createReviewMock.mockRejectedValueOnce(new ReviewAlreadyExistsError());

    const res = await POST(req(validBody));

    expect(res.status).toBe(409);
    expect((await res.json()).error).toBe("Você já avaliou este produto");
  });

  it("500 para erro inesperado, sem vazar a mensagem interna", async () => {
    createReviewMock.mockRejectedValueOnce(
      new Error("detalhe interno do banco"),
    );

    const res = await POST(req(validBody));

    expect(res.status).toBe(500);
    expect(JSON.stringify(await res.json())).not.toContain("detalhe interno");
  });
});
