import { z } from "zod";

export const signUpSchema = z
  .object({
    firstName: z
      .string({ error: "Informe o primeiro nome" })
      .trim()
      .min(1, "Informe o primeiro nome")
      .max(100, "O primeiro nome deve ter no máximo 100 caracteres"),
    lastName: z
      .string({ error: "Informe o sobrenome" })
      .trim()
      .min(1, "Informe o sobrenome")
      .max(100, "O sobrenome deve ter no máximo 100 caracteres"),
    email: z
      .string({ error: "Informe o e-mail" })
      .trim()
      .toLowerCase()
      .pipe(z.email("Informe um e-mail válido")),
    password: z
      .string({ error: "Informe a senha" })
      .min(8, "A senha deve ter pelo menos 8 caracteres")
      .max(128, "A senha deve ter no máximo 128 caracteres")
      .refine(
        (value) => new TextEncoder().encode(value).length <= 72,
        "A senha é longa demais (máximo de 72 bytes)",
      ),
    confirmPassword: z.string({ error: "Confirme a senha" }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "As senhas não conferem",
    path: ["confirmPassword"],
  });

export type SignUpInput = z.infer<typeof signUpSchema>;
