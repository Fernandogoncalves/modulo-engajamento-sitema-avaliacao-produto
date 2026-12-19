import { beforeEach, describe, expect, it, vi } from "vitest";

const db = vi.hoisted(() => ({
  table: "" as string,
  payload: undefined as Record<string, unknown> | undefined,
  result: { data: { id: "x" }, error: null as { message: string } | null },
}));

vi.mock("server-only", () => ({}));

vi.mock("@/server/supabase", () => ({
  supabaseAdmin: {
    from(table: string) {
      db.table = table;
      return {
        insert(payload: Record<string, unknown>) {
          db.payload = payload;
          return {
            select() {
              return {
                single: async () => db.result,
              };
            },
          };
        },
      };
    },
  },
}));

import { saveNpsResponse } from "./save-nps-response";

describe("saveNpsResponse", () => {
  beforeEach(() => {
    db.table = "";
    db.payload = undefined;
    db.result = { data: { id: "x" }, error: null };
  });

  it("grava na tabela nps_responses somente id, score e comment", async () => {
    await saveNpsResponse({ score: 9, comment: "ótimo" });
    expect(db.table).toBe("nps_responses");
    expect(Object.keys(db.payload ?? {}).sort()).toEqual([
      "comment",
      "id",
      "score",
    ]);
    expect(db.payload?.score).toBe(9);
    expect(db.payload?.comment).toBe("ótimo");
  });

  it("gera o id com nanoid (21 caracteres)", async () => {
    await saveNpsResponse({ score: 0, comment: null });
    expect(String(db.payload?.id)).toMatch(/^[\w-]{21}$/);
  });

  it("retorna o id gravado", async () => {
    db.result = { data: { id: "abc" }, error: null };
    await expect(saveNpsResponse({ score: 1, comment: null })).resolves.toEqual(
      { id: "abc" },
    );
  });

  it("lança Error quando o banco falha", async () => {
    db.result = {
      data: null as unknown as { id: string },
      error: { message: "boom" },
    };
    await expect(saveNpsResponse({ score: 1, comment: null })).rejects.toThrow(
      "Falha ao salvar a resposta NPS",
    );
  });
});
