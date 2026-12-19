import "server-only";
import bcrypt from "bcryptjs";
import type { SignInInput } from "@/lib/validations/sign-in";
import { supabaseAdmin } from "@/server/supabase";

// Mensagem genérica: não revela se o e-mail existe nem qual campo falhou (evita enumeração de contas).
export class InvalidCredentialsError extends Error {
  constructor() {
    super("E-mail ou senha inválidos");
    this.name = "InvalidCredentialsError";
  }
}

// bcrypt só considera os primeiros 72 bytes; senhas maiores são recusadas como credencial inválida.
const BCRYPT_MAX_BYTES = 72;

export type SignedInAccount = {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
};

export async function signIn(input: SignInInput): Promise<SignedInAccount> {
  const email = input.email.trim().toLowerCase();

  const { data, error } = await supabaseAdmin
    .from("accounts")
    .select("id, email, first_name, last_name, password, active")
    .eq("email", email)
    .maybeSingle();

  if (error) {
    throw new Error(`Falha ao buscar a conta: ${error.message}`);
  }

  if (!data || data.active === false) {
    throw new InvalidCredentialsError();
  }

  if (new TextEncoder().encode(input.password).length > BCRYPT_MAX_BYTES) {
    throw new InvalidCredentialsError();
  }

  const passwordMatches = await bcrypt.compare(input.password, data.password);
  if (!passwordMatches) {
    throw new InvalidCredentialsError();
  }

  return {
    id: data.id,
    email: data.email,
    firstName: data.first_name,
    lastName: data.last_name,
  };
}
