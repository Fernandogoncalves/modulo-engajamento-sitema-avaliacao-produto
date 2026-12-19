import "server-only";
import { cookies } from "next/headers";
import { env } from "@/server/env";
import { signSessionToken, verifySessionToken } from "@/server/session-token";

const SESSION_COOKIE = "session";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 dias

// Grava o cookie de sessão. Lança erro se SESSION_SECRET não estiver configurado (nenhuma sessão é criada).
export async function createSession(accountId: string): Promise<void> {
  const token = await signSessionToken(accountId, env.sessionSecret);
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

// Lê o cookie, valida o JWT e devolve o accountId, ou null se ausente, adulterado ou expirado.
export async function getSessionAccountId(): Promise<string | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) {
    return null;
  }
  return verifySessionToken(token, env.sessionSecret);
}
