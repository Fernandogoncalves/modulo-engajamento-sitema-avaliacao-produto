import "server-only";
import { nanoid } from "nanoid";
import type { CreateReviewInput } from "@/lib/validations/review";
import { supabaseAdmin } from "@/server/supabase";

export class ReviewAlreadyExistsError extends Error {
  constructor() {
    super("Você já avaliou este produto");
    this.name = "ReviewAlreadyExistsError";
  }
}

const UNIQUE_VIOLATION = "23505";

export type CreatedReview = {
  id: string;
  productId: string;
  rating: number;
  comment: string | null;
  createdAt: string;
};

export async function createReview(
  accountId: string,
  input: CreateReviewInput,
): Promise<CreatedReview> {
  const { data, error } = await supabaseAdmin
    .from("reviews")
    .insert({
      id: nanoid(),
      account_id: accountId,
      product_id: input.productId,
      rating: input.rating,
      comment: input.comment,
    })
    .select("id, product_id, rating, comment, created_at")
    .single();

  if (error) {
    if (error.code === UNIQUE_VIOLATION) {
      throw new ReviewAlreadyExistsError();
    }
    throw new Error(`Falha ao salvar a avaliação: ${error.message}`);
  }

  return {
    id: data.id,
    productId: data.product_id,
    rating: data.rating,
    comment: data.comment,
    createdAt: data.created_at,
  };
}
