import { describe, expect, it } from "vitest";
import { signInSchema } from "./sign-in";

describe("signInSchema", () => {
  it("normaliza e-mail com espaços e maiúsculas", () => {
    const r = signInSchema.parse({ email: "  Ana@Mail.COM ", password: "x" });
    expect(r.email).toBe("ana@mail.com");
  });
  it("rejeita e-mail inválido", () => {
    expect(() =>
      signInSchema.parse({ email: "nao-e-email", password: "x" }),
    ).toThrow();
  });
  it("exige senha", () => {
    expect(() =>
      signInSchema.parse({ email: "a@b.com", password: "" }),
    ).toThrow();
  });
  it("aceita senha de até 128 caracteres sem validar força (login não cria senha)", () => {
    expect(() =>
      signInSchema.parse({ email: "a@b.com", password: "a".repeat(128) }),
    ).not.toThrow();
  });
  it("rejeita senha com mais de 128 caracteres", () => {
    expect(() =>
      signInSchema.parse({ email: "a@b.com", password: "a".repeat(129) }),
    ).toThrow();
  });
});
