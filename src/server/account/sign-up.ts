import "server-only";
import { nanoid } from "nanoid";
import type { SignUpInput } from "@/lib/validations/sign-up";
import { hashPassword } from "@/server/password";
import { supabaseAdmin } from "@/server/supabase";

export class EmailAlreadyRegisteredError extends Error {
  constructor() {
    super("Já existe uma conta com este e-mail");
    this.name = "EmailAlreadyRegisteredError";
  }
}

const UNIQUE_VIOLATION = "23505";

export async function signUp(input: SignUpInput) {
  const { hash, salt } = await hashPassword(input.password);

  const { data, error } = await supabaseAdmin
    .from("accounts")
    .insert({
      id: nanoid(),
      first_name: input.firstName,
      last_name: input.lastName,
      email: input.email,
      password: hash,
      salt,
    })
    .select("id, email")
    .single();

  if (error) {
    if (error.code === UNIQUE_VIOLATION) {
      throw new EmailAlreadyRegisteredError();
    }
    throw new Error(`Falha ao salvar a conta: ${error.message}`);
  }

  return data;
}
