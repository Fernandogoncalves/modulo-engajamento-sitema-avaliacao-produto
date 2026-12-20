import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getSessionAccountId: vi.fn(),
  createProductFeedback: vi.fn(),
}));

vi.mock("@/server/session", () => ({
  getSessionAccountId: mocks.getSessionAccountId,
}));

vi.mock("@/server/product-feedback/create-product-feedback", () => {
  class ProductNotFoundError extends Error {
    constructor() {
      super("Produto não encontrado");
      this.name = "ProductNotFoundError";
    }
  }
  return {
    ProductNotFoundError,
    createProductFeedback: mocks.createProductFeedback,
  };
});

import { POST } from "./route";

const validBody = { productId: "prod_1", score: 4, comment: "Muito bom" };

function jsonRequest(body: unknown) {
  return new Request("http://localhost/api/v1/feedbacks", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

describe("POST /api/v1/feedbacks", () => {
  beforeEach(() => {
    mocks.getSessionAccountId.mockReset();
    mocks.getSessionAccountId.mockResolvedValue("acc_sessao");
    mocks.createProductFeedback.mockReset();
    mocks.createProductFeedback.mockResolvedValue({
      id: "fb_1",
      productId: "prod_1",
      score: 4,
      comment: "Muito bom",
      createdAt: "2026-12-19T10:00:00.000Z",
    });
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("responde 401 sem sessão, sem gravar nada", async () => {
    mocks.getSessionAccountId.mockResolvedValue(null);

    const response = await POST(jsonRequest(validBody));

    expect(response.status).toBe(401);
    expect(mocks.createProductFeedback).not.toHaveBeenCalled();
  });

  it("responde 201 e o autor é o da sessão, mesmo que o corpo traga outro", async () => {
    const response = await POST(
      jsonRequest({ ...validBody, createdBy: "outro_usuario" }),
    );

    expect(response.status).toBe(201);
    expect(mocks.createProductFeedback).toHaveBeenCalledWith(
      "acc_sessao",
      validBody,
    );
    expect(await response.json()).toHaveProperty("feedback.id", "fb_1");
  });

  it.each([
    ["nota 6", { ...validBody, score: 6 }],
    ["nota 0", { ...validBody, score: 0 }],
    ["comentário vazio", { ...validBody, comment: "   " }],
    ["comentário ausente", { productId: "prod_1", score: 4 }],
  ])("responde 400 para %s", async (_label, body) => {
    const response = await POST(jsonRequest(body));

    expect(response.status).toBe(400);
    expect(mocks.createProductFeedback).not.toHaveBeenCalled();
  });

  it("responde 400 com issues apontando o campo score", async () => {
    const response = await POST(jsonRequest({ ...validBody, score: 9 }));
    const data = (await response.json()) as { issues: { path: string }[] };

    expect(data.issues.map((issue) => issue.path)).toContain("score");
  });

  it("responde 400 para corpo JSON malformado", async () => {
    const response = await POST(jsonRequest("{ não é json"));

    expect(response.status).toBe(400);
    expect(mocks.createProductFeedback).not.toHaveBeenCalled();
  });

  it("responde 404 quando o produto não existe", async () => {
    const { ProductNotFoundError } = await import(
      "@/server/product-feedback/create-product-feedback"
    );
    mocks.createProductFeedback.mockRejectedValue(new ProductNotFoundError());

    const response = await POST(jsonRequest(validBody));

    expect(response.status).toBe(404);
    expect((await response.json()).error).toBe("Produto não encontrado");
  });

  it("responde 500 sem vazar a mensagem interna", async () => {
    mocks.createProductFeedback.mockRejectedValue(
      new Error("detalhe interno secreto"),
    );

    const response = await POST(jsonRequest(validBody));
    const text = await response.text();

    expect(response.status).toBe(500);
    expect(text).not.toContain("detalhe interno secreto");
  });
});
