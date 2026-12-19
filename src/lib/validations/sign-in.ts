import { z } from "zod";

export const signInSchema = z.object({
  email: z
    .string({ error: "Informe o e-mail" })
    .trim()
    .toLowerCase()
    .pipe(z.email("Informe um e-mail válido")),
  password: z
    .string({ error: "Informe a senha" })
    .min(1, "Informe a senha")
    .max(128, "A senha deve ter no máximo 128 caracteres"),
});

export type SignInInput = z.infer<typeof signInSchema>;
