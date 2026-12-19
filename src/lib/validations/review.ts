import { z } from "zod";

const hasControlCharacter = (value: string) =>
  [...value].some((char) => {
    const code = char.charCodeAt(0);
    return code < 32 || code === 127;
  });

// Regra do identificador do produto, compartilhada com a rota de listagem.
export const productIdSchema = z
  .string({ error: "Informe o produto" })
  .trim()
  .min(1, "Informe o produto")
  .max(255, "O identificador do produto deve ter no máximo 255 caracteres")
  .refine(
    (value) => !hasControlCharacter(value),
    "O identificador do produto contém caracteres inválidos",
  );

export const createReviewSchema = z.object({
  productId: productIdSchema,
  rating: z
    .number({ error: "Informe a nota" })
    .int("A nota deve ser um número inteiro")
    .min(1, "A nota deve ser de 1 a 5")
    .max(5, "A nota deve ser de 1 a 5"),
  comment: z
    .string()
    .trim()
    .max(1000, "O comentário deve ter no máximo 1000 caracteres")
    .optional()
    .transform((value) => (value ? value : null)),
});

export type CreateReviewInput = z.output<typeof createReviewSchema>;
