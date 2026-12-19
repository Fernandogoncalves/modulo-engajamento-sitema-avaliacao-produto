import { describe, expect, it } from "vitest";
import { signSessionToken, verifySessionToken } from "./session-token";

const SECRET = "segredo-de-teste-com-pelo-menos-32-caracteres";

describe("session token", () => {
  it("devolve o accountId de um token válido", async () => {
    const token = await signSessionToken("acc_123", SECRET);
    expect(await verifySessionToken(token, SECRET)).toBe("acc_123");
  });
  it("devolve null para token adulterado", async () => {
    const token = await signSessionToken("acc_123", SECRET);
    const tampered = token.slice(0, -2) + "xx";
    expect(await verifySessionToken(tampered, SECRET)).toBeNull();
  });
  it("devolve null para token assinado com outra chave", async () => {
    const token = await signSessionToken(
      "acc_123",
      "outra-chave-com-pelo-menos-32-chars",
    );
    expect(await verifySessionToken(token, SECRET)).toBeNull();
  });
  it("devolve null para token expirado", async () => {
    const token = await signSessionToken("acc_123", SECRET, {
      expiresInSeconds: -1,
    });
    expect(await verifySessionToken(token, SECRET)).toBeNull();
  });
  it("devolve null para lixo", async () => {
    expect(await verifySessionToken("não-é-jwt", SECRET)).toBeNull();
  });
});
