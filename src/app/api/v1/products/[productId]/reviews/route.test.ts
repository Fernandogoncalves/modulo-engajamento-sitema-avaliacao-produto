import { beforeEach, describe, expect, it, vi } from "vitest";

const { listReviewsMock } = vi.hoisted(() => ({ listReviewsMock: vi.fn() }));

vi.mock("server-only", () => ({}));
vi.mock("@/server/review/list-reviews", () => ({
  listReviews: listReviewsMock,
}));

const { GET } = await import("./route");

const page = {
  items: [
    {
      id: "rev_2",
      rating: 4,
      comment: "Bom",
      createdAt: "2026-12-19T10:00:00.000Z",
      firstName: "Ana",
      lastName: "Souza",
    },
  ],
  nextCursor: "rev_2",
  summary: { count: 3, average: 4.3 },
};

const call = (productId: string, query = "") => {
  const url = `http://x/api/v1/products/${encodeURIComponent(productId)}/reviews${query}`;
  return GET(new Request(url), {
    params: Promise.resolve({ productId }),
  });
};

beforeEach(() => {
  listReviewsMock.mockReset();
  listReviewsMock.mockResolvedValue(page);
});

describe("GET /api/v1/products/[productId]/reviews", () => {
  it("200 com items, nextCursor e summary", async () => {
    const res = await call("prod_1");

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual(page);
    expect(listReviewsMock).toHaveBeenCalledWith({
      productId: "prod_1",
      limit: undefined,
      cursor: null,
    });
  });

  it("passa limit e cursor da query string para listReviews", async () => {
    await call("prod_1", "?limit=10&cursor=rev_9");

    expect(listReviewsMock).toHaveBeenCalledWith({
      productId: "prod_1",
      limit: 10,
      cursor: "rev_9",
    });
  });

  it("400 para productId com mais de 255 caracteres", async () => {
    const res = await call("a".repeat(256));

    expect(res.status).toBe(400);
    expect(listReviewsMock).not.toHaveBeenCalled();
  });

  it("400 para productId com caractere de controle", async () => {
    const res = await call("a\u0007b");

    expect(res.status).toBe(400);
    expect(listReviewsMock).not.toHaveBeenCalled();
  });

  it("400 para limit não numérico", async () => {
    const res = await call("prod_1", "?limit=abc");

    expect(res.status).toBe(400);
    expect(listReviewsMock).not.toHaveBeenCalled();
  });

  it("500 para erro inesperado, sem vazar a mensagem interna", async () => {
    listReviewsMock.mockRejectedValueOnce(
      new Error("detalhe interno do banco"),
    );

    const res = await call("prod_1");

    expect(res.status).toBe(500);
    expect(JSON.stringify(await res.json())).not.toContain("detalhe interno");
  });
});
