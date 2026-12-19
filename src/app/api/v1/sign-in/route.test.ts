import { describe, expect, it, vi } from "vitest";

const { signInMock, createSessionMock } = vi.hoisted(() => ({
  signInMock: vi.fn(),
  createSessionMock: vi.fn(),
}));
vi.mock("@/server/account/sign-in", () => {
  class InvalidCredentialsError extends Error {
    constructor() {
      super("E-mail ou senha inválidos");
      this.name = "InvalidCredentialsError";
    }
  }
  return { InvalidCredentialsError, signIn: signInMock };
});
vi.mock("@/server/session", () => ({ createSession: createSessionMock }));
vi.mock("server-only", () => ({}));

const { POST } = await import("./route");
const { InvalidCredentialsError } = await import("@/server/account/sign-in");
const req = (body: unknown, raw?: string) =>
  new Request("http://x/api/v1/sign-in", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: raw ?? JSON.stringify(body),
  });

describe("POST /api/v1/sign-in", () => {
  it("400 para JSON malformado", async () => {
    const res = await POST(req(null, "{nao-json"));
    expect(res.status).toBe(400);
  });
  it("400 para e-mail inválido, com issues", async () => {
    const res = await POST(req({ email: "x", password: "y" }));
    expect(res.status).toBe(400);
    expect((await res.json()).issues[0].path).toBe("email");
  });
  it("401 com mensagem genérica quando credenciais não batem", async () => {
    signInMock.mockRejectedValueOnce(new InvalidCredentialsError());
    const res = await POST(req({ email: "a@b.com", password: "errada" }));
    expect(res.status).toBe(401);
    expect((await res.json()).error).toBe("E-mail ou senha inválidos");
  });
  it("200, cria sessão e não devolve password nem salt", async () => {
    signInMock.mockResolvedValueOnce({
      id: "acc_1",
      email: "a@b.com",
      firstName: "Ana",
      lastName: "Silva",
    });
    const res = await POST(
      req({ email: "a@b.com", password: "senha-correta" }),
    );
    expect(res.status).toBe(200);
    expect(createSessionMock).toHaveBeenCalledWith("acc_1");
    const body = await res.json();
    expect(body).toEqual({
      id: "acc_1",
      email: "a@b.com",
      firstName: "Ana",
      lastName: "Silva",
    });
  });
  it("500 para erro inesperado, sem vazar a mensagem interna", async () => {
    signInMock.mockRejectedValueOnce(new Error("detalhe interno do banco"));
    const res = await POST(req({ email: "a@b.com", password: "x" }));
    expect(res.status).toBe(500);
    expect(JSON.stringify(await res.json())).not.toContain("detalhe interno");
  });
});
