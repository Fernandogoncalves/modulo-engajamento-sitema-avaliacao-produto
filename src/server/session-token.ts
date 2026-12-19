import { jwtVerify, SignJWT } from "jose";

const ALGORITHM = "HS256";
const DEFAULT_EXPIRES_IN_SECONDS = 60 * 60 * 24 * 7; // 7 dias

export async function signSessionToken(
  accountId: string,
  secret: string,
  options: { expiresInSeconds?: number } = {},
): Promise<string> {
  const expiresInSeconds =
    options.expiresInSeconds ?? DEFAULT_EXPIRES_IN_SECONDS;
  const now = Math.floor(Date.now() / 1000);
  return new SignJWT({})
    .setProtectedHeader({ alg: ALGORITHM })
    .setSubject(accountId)
    .setIssuedAt(now)
    .setExpirationTime(now + expiresInSeconds)
    .sign(new TextEncoder().encode(secret));
}

// Devolve o accountId (claim `sub`) ou null para qualquer token inválido, adulterado ou expirado.
export async function verifySessionToken(
  token: string,
  secret: string,
): Promise<string | null> {
  try {
    const { payload } = await jwtVerify(
      token,
      new TextEncoder().encode(secret),
      {
        algorithms: [ALGORITHM],
      },
    );
    return typeof payload.sub === "string" ? payload.sub : null;
  } catch {
    return null;
  }
}
