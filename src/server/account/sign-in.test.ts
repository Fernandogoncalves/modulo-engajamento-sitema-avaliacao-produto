import bcrypt from "bcryptjs";
import { beforeEach, describe, expect, it, vi } from "vitest";

let row: unknown = null;
vi.mock("@/server/supabase", () => ({
  supabaseAdmin: {
    from: () => ({
      select: () => ({
        eq: () => ({ maybeSingle: async () => ({ data: row, error: null }) }),
      }),
    }),
  },
}));
vi.mock("server-only", () => ({}));

const { signIn, InvalidCredentialsError } = await import("./sign-in");

describe("signIn", () => {
  beforeEach(async () => {
    const hash = await bcrypt.hash("senha-correta", 4);
    row = {
      id: "acc_1",
      email: "ana@mail.com",
      first_name: "Ana",
      last_name: "Silva",
      password: hash,
      active: true,
    };
  });

  it("loga com senha correta e não devolve password nem salt", async () => {
    const r = await signIn({
      email: "ana@mail.com",
      password: "senha-correta",
    });
    expect(r).toEqual({
      id: "acc_1",
      email: "ana@mail.com",
      firstName: "Ana",
      lastName: "Silva",
    });
  });
  it("recusa senha errada com InvalidCredentialsError", async () => {
    await expect(
      signIn({ email: "ana@mail.com", password: "errada" }),
    ).rejects.toBeInstanceOf(InvalidCredentialsError);
  });
  it("recusa e-mail inexistente com a mesma classe de erro", async () => {
    row = null;
    await expect(
      signIn({ email: "x@mail.com", password: "qualquer" }),
    ).rejects.toBeInstanceOf(InvalidCredentialsError);
  });
  it("recusa conta inativa com a mesma classe de erro", async () => {
    row = { ...(row as object), active: false };
    await expect(
      signIn({ email: "ana@mail.com", password: "senha-correta" }),
    ).rejects.toBeInstanceOf(InvalidCredentialsError);
  });
  it("trata senha acima de 72 bytes como credencial inválida, sem lançar erro interno", async () => {
    await expect(
      signIn({ email: "ana@mail.com", password: "a".repeat(73) }),
    ).rejects.toBeInstanceOf(InvalidCredentialsError);
  });
});
