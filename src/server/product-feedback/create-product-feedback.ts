import "server-only";
import { nanoid } from "nanoid";
import type { ProductFeedbackInput } from "@/lib/validations/product-feedback";
import { supabaseAdmin } from "@/server/supabase";

export class ProductNotFoundError extends Error {
  constructor() {
    super("Produto não encontrado");
    this.name = "ProductNotFoundError";
  }
}

// Violação de chave estrangeira: o produto informado não existe em products.
const FOREIGN_KEY_VIOLATION = "23503";

export type CreatedProductFeedback = {
  id: string;
  productId: string;
  score: number;
  comment: string;
  createdAt: string;
};

export async function createProductFeedback(
  accountId: string,
  input: ProductFeedbackInput,
): Promise<CreatedProductFeedback> {
  const { data, error } = await supabaseAdmin
    .from("products_feedbacks")
    .insert({
      id: nanoid(),
      product_id: input.productId,
      score: input.score,
      comment: input.comment,
      created_by: accountId,
    })
    .select("id, product_id, score, comment, created_at")
    .single();

  if (error) {
    if (error.code === FOREIGN_KEY_VIOLATION) {
      throw new ProductNotFoundError();
    }
    throw new Error(`Falha ao salvar o feedback: ${error.message}`);
  }

  return {
    id: data.id,
    productId: data.product_id,
    score: data.score,
    comment: data.comment,
    createdAt: data.created_at,
  };
}
