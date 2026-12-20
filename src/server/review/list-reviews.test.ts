import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

type Row = {
  id: string;
  rating: number;
  comment: string | null;
  created_at: string;
  accounts: { first_name: string; last_name: string; email?: string };
};

type Call = {
  select?: string;
  filters: string[];
  or?: string;
  limit?: number;
  range?: [number, number];
  maybeSingle?: boolean;
};

const db: {
  items: Row[];
  summary: {
    review_count: number | string;
    average_rating: number | string | null;
  };
  cursorRow: { created_at: string } | null;
  calls: Call[];
  rpcCalls: { name: string; args: unknown }[];
} = {
  items: [],
  summary: { review_count: 0, average_rating: null },
  cursorRow: null,
  calls: [],
  rpcCalls: [],
};

function respond(call: Call) {
  if (call.maybeSingle) {
    return { data: db.cursorRow, error: null };
  }
  return { data: db.items, error: null };
}

vi.mock("@/server/supabase", () => ({
  supabaseAdmin: {
    rpc: (name: string, args: unknown) => {
      db.rpcCalls.push({ name, args });
      return Promise.resolve({ data: [db.summary], error: null });
    },
    from: (table: string) => {
      expect(table).toBe("reviews");
      const call: Call = { filters: [] };
      db.calls.push(call);
      // Métodos terminais (limit, range, maybeSingle) devolvem a resposta como Promise.
      const api = {
        select(columns: string) {
          call.select = columns;
          return api;
        },
        eq(column: string, value: string) {
          call.filters.push(`${column}=${value}`);
          return api;
        },
        or(expression: string) {
          call.or = expression;
          return api;
        },
        order() {
          return api;
        },
        limit(n: number) {
          call.limit = n;
          return Promise.resolve(respond(call));
        },
        range(from: number, to: number) {
          call.range = [from, to];
          return Promise.resolve(respond(call));
        },
        maybeSingle() {
          call.maybeSingle = true;
          return Promise.resolve(respond(call));
        },
      };
      return api;
    },
  },
}));

import { listReviews } from "./list-reviews";

function makeRow(index: number, rating = 4): Row {
  return {
    id: `rev_${String(index).padStart(3, "0")}`,
    rating,
    comment: `comentário ${index}`,
    created_at: new Date(Date.UTC(2026, 11, 19, 10, index)).toISOString(),
    accounts: {
      first_name: "Ana",
      last_name: "Souza",
      email: "ana@example.com",
    },
  };
}

// Lista de itens da consulta principal, como o banco devolveria (mais recente primeiro).
const itemsQuery = () => db.calls.find((c) => c.select?.includes("accounts"));

beforeEach(() => {
  db.items = [];
  db.summary = { review_count: 0, average_rating: null };
  db.cursorRow = null;
  db.calls = [];
  db.rpcCalls = [];
});

describe("listReviews", () => {
  it("limit padrão é 20 e o máximo é 50", async () => {
    db.items = [makeRow(1)];
    await listReviews({ productId: "p1" });
    expect(itemsQuery()?.limit).toBe(21);

    db.calls = [];
    await listReviews({ productId: "p1", limit: 500 });
    expect(itemsQuery()?.limit).toBe(51);
  });

  it("nextCursor é o id do último item quando há mais um registro além do limit", async () => {
    db.items = [makeRow(3), makeRow(2), makeRow(1)];
    const result = await listReviews({ productId: "p1", limit: 2 });

    expect(result.items).toHaveLength(2);
    expect(result.nextCursor).toBe("rev_002");
  });

  it("nextCursor é null quando não há mais páginas", async () => {
    db.items = [makeRow(2), makeRow(1)];
    const result = await listReviews({ productId: "p1", limit: 20 });

    expect(result.items).toHaveLength(2);
    expect(result.nextCursor).toBeNull();
  });

  it("usa o cursor como filtro keyset, sem repetir itens", async () => {
    db.cursorRow = { created_at: "2026-12-19T10:05:00.000Z" };
    db.items = [makeRow(4)];

    await listReviews({ productId: "p1", limit: 2, cursor: "rev_005" });

    const cursorLookup = db.calls.find((c) => c.maybeSingle);
    expect(cursorLookup?.filters).toEqual(["id=rev_005", "product_id=p1"]);
    expect(itemsQuery()?.or).toBe(
      "created_at.lt.2026-12-19T10:05:00.000Z,and(created_at.eq.2026-12-19T10:05:00.000Z,id.lt.rev_005)",
    );
  });

  it("cursor desconhecido responde página vazia", async () => {
    db.cursorRow = null;

    const result = await listReviews({ productId: "p1", cursor: "nao_existe" });

    expect(result.items).toEqual([]);
    expect(result.nextCursor).toBeNull();
    expect(itemsQuery()).toBeUndefined();
  });

  it("summary vem do banco para o produto inteiro, não só da página", async () => {
    db.items = [makeRow(1, 5)];
    db.summary = { review_count: 4, average_rating: 3.5 };

    const result = await listReviews({ productId: "p1", limit: 1 });

    expect(result.summary).toEqual({ count: 4, average: 3.5 });
    expect(db.rpcCalls).toEqual([
      { name: "product_review_summary", args: { p_product_id: "p1" } },
    ]);
  });

  it("não lê as notas linha a linha para calcular a média", async () => {
    db.items = [makeRow(1, 5)];
    db.summary = { review_count: 1500, average_rating: 4 };

    const result = await listReviews({ productId: "p1" });

    expect(result.summary).toEqual({ count: 1500, average: 4 });
    expect(db.calls.some((c) => c.select === "rating")).toBe(false);
  });

  it("converte média e contagem vindas como texto do PostgREST", async () => {
    db.summary = { review_count: "3", average_rating: "4.3" };

    const result = await listReviews({ productId: "p1" });

    expect(result.summary).toEqual({ count: 3, average: 4.3 });
  });

  it("produto sem avaliações responde items vazio e average null", async () => {
    const result = await listReviews({ productId: "p1" });

    expect(result).toEqual({
      items: [],
      nextCursor: null,
      summary: { count: 0, average: null },
    });
  });

  it("expõe só nome e sobrenome do autor", async () => {
    db.items = [makeRow(1)];

    const result = await listReviews({ productId: "p1" });

    expect(result.items[0]).toEqual({
      id: "rev_001",
      rating: 4,
      comment: "comentário 1",
      createdAt: makeRow(1).created_at,
      firstName: "Ana",
      lastName: "Souza",
    });
    expect(Object.keys(result.items[0])).not.toContain("email");
  });
});
