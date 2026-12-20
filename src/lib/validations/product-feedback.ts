import { z } from "zod";
import { productIdSchema } from "./review";

export const productFeedbackSchema = z.object({
  productId: productIdSchema,
  score: z
    .number({ error: "Informe a nota" })
    .int("A nota deve ser um número inteiro")
    .min(1, "A nota deve ser de 1 a 5")
    .max(5, "A nota deve ser de 1 a 5"),
  comment: z
    .string({ error: "Escreva um comentário" })
    .trim()
    .min(1, "Escreva um comentário")
    .refine(
      (value) => [...value].length <= 500,
      "O comentário deve ter no máximo 500 caracteres",
    ),
});

export type ProductFeedbackInput = z.output<typeof productFeedbackSchema>;
