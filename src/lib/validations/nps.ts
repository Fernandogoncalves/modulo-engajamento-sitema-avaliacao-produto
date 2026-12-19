import { z } from "zod";

export const NPS_COMMENT_MAX_LENGTH = 500;

export const npsSchema = z.object({
  score: z
    .number({ error: "Escolha uma nota de 0 a 10" })
    .int("Escolha uma nota inteira de 0 a 10")
    .min(0, "Escolha uma nota de 0 a 10")
    .max(10, "Escolha uma nota de 0 a 10"),
  comment: z
    .string({ error: "O comentário deve ser texto" })
    .trim()
    // Conta por ponto de código (emoji e acento contam como 1), não por unidade UTF-16.
    .refine(
      (value) => [...value].length <= NPS_COMMENT_MAX_LENGTH,
      `O comentário deve ter no máximo ${NPS_COMMENT_MAX_LENGTH} caracteres`,
    )
    .nullish()
    .transform((value) => (value ? value : null)),
});

export type NpsInput = z.infer<typeof npsSchema>;
