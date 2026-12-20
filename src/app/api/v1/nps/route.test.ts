import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  saveNpsResponse: vi.fn(),
}));

vi.mock("@/server/nps/save-nps-response", () => ({
  saveNpsResponse: mocks.saveNpsResponse,
}));

import { POST } from "./route";

function jsonRequest(body: unknown, headers: Record<string, string> = {}) {
  return new Request("http://localhost/api/v1/nps", {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

describe("POST /api/v1/nps", () => {
  beforeEach(() => {
    mocks.saveNpsResponse.mockReset();
    mocks.saveNpsResponse.mockResolvedValue({ id: "resp-1" });
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("responde 201 com { id } para nota válida e grava só score e comment", async () => {
    const response = await POST(jsonRequest({ score: 9, comment: "  bom  " }));

    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ id: "resp-1" });
    expect(mocks.saveNpsResponse).toHaveBeenCalledWith({
      score: 9,
      comment: "bom",
    });
  });

  it("aceita nota 0 sem comentário", async () => {
    const response = await POST(jsonRequest({ score: 0 }));
    expect(response.status).toBe(201);
    expect(mocks.saveNpsResponse).toHaveBeenCalledWith({
      score: 0,
      comment: null,
    });
  });

  it.each([
    ["nota 11", { score: 11 }],
    ["nota -1", { score: -1 }],
    ["nota 7.5", { score: 7.5 }],
    ["nota como texto", { score: "7" }],
    ["comentário com 501 caracteres", { score: 5, comment: "a".repeat(501) }],
  ])("responde 400 para %s", async (_label, body) => {
    const response = await POST(jsonRequest(body));

    expect(response.status).toBe(400);
    expect(mocks.saveNpsResponse).not.toHaveBeenCalled();
  });

  it("responde 400 com issues apontando o campo score", async () => {
    const response = await POST(jsonRequest({ score: 11 }));
    const data = (await response.json()) as {
      issues: { path: string }[];
    };

    expect(data.issues.map((issue) => issue.path)).toContain("score");
  });

  it("responde 400 para corpo JSON malformado", async () => {
    const response = await POST(jsonRequest("{ não é json"));

    expect(response.status).toBe(400);
    expect(mocks.saveNpsResponse).not.toHaveBeenCalled();
  });

  it("responde 413 quando Content-Length passa de 4096 bytes", async () => {
    const response = await POST(
      jsonRequest({ score: 5 }, { "content-length": "5000" }),
    );

    expect(response.status).toBe(413);
    expect(mocks.saveNpsResponse).not.toHaveBeenCalled();
  });

  it("responde 413 quando o corpo real passa de 4096 bytes, mesmo sem Content-Length", async () => {
    const padded = JSON.stringify({ score: 5, comment: "a".repeat(4200) });
    const response = await POST(jsonRequest(padded));

    expect(response.status).toBe(413);
    expect(mocks.saveNpsResponse).not.toHaveBeenCalled();
  });

  it("responde 413 para corpo em stream que passa de 4096 bytes, sem Content-Length", async () => {
    const encoder = new TextEncoder();
    const chunk = encoder.encode(" ".repeat(1024));
    const stream = new ReadableStream<Uint8Array>({
      pull(controller) {
        controller.enqueue(chunk);
      },
    });
    const request = new Request("http://localhost/api/v1/nps", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: stream,
      duplex: "half",
    } as RequestInit);

    const response = await POST(request);

    expect(response.status).toBe(413);
    expect(mocks.saveNpsResponse).not.toHaveBeenCalled();
  });

  it("responde 500 sem vazar a mensagem interna", async () => {
    mocks.saveNpsResponse.mockRejectedValue(
      new Error("detalhe interno secreto"),
    );

    const response = await POST(jsonRequest({ score: 5 }));
    const text = await response.text();

    expect(response.status).toBe(500);
    expect(text).not.toContain("detalhe interno secreto");
    expect(JSON.parse(text)).toHaveProperty("error");
  });
});
