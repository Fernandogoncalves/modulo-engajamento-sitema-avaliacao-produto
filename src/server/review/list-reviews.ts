import "server-only";
import { supabaseAdmin } from "@/server/supabase";
import { computeSummary, type ReviewSummary } from "./summary";

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 50;
// Tamanho de cada leitura das notas (o limite padrão de linhas do PostgREST).
const RATINGS_PAGE_SIZE = 1000;

export type ReviewItem = {
  id: string;
  rating: number;
  comment: string | null;
  createdAt: string;
  firstName: string;
  lastName: string;
};

export type ListReviewsResult = {
  items: ReviewItem[];
  nextCursor: string | null;
  summary: ReviewSummary;
};

type ListReviewsInput = {
  productId: string;
  limit?: number;
  cursor?: string | null;
};

type ReviewRow = {
  id: string;
  rating: number;
  comment: string | null;
  created_at: string;
  accounts: { first_name: string; last_name: string };
};

export async function listReviews({
  productId,
  limit = DEFAULT_LIMIT,
  cursor = null,
}: ListReviewsInput): Promise<ListReviewsResult> {
  const pageSize = Math.min(Math.max(Math.trunc(limit), 1), MAX_LIMIT);
  const summary = computeSummary(await fetchAllRatings(productId));

  let cursorCreatedAt: string | null = null;
  if (cursor) {
    cursorCreatedAt = await findCursorCreatedAt(productId, cursor);
    // Cursor que não pertence ao produto (ou não existe) não tem página seguinte.
    if (!cursorCreatedAt) {
      return { items: [], nextCursor: null, summary };
    }
  }

  let query = supabaseAdmin
    .from("reviews")
    .select("id, rating, comment, created_at, accounts(first_name, last_name)")
    .eq("product_id", productId);

  // O cursor foi validado acima contra o banco, então o id é seguro para o filtro.
  if (cursor && cursorCreatedAt) {
    query = query.or(
      `created_at.lt.${cursorCreatedAt},and(created_at.eq.${cursorCreatedAt},id.lt.${cursor})`,
    );
  }

  const { data, error } = await query
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(pageSize + 1);

  if (error) {
    throw new Error(`Falha ao listar as avaliações: ${error.message}`);
  }

  const rows = (data ?? []) as unknown as ReviewRow[];
  const hasNextPage = rows.length > pageSize;
  const pageRows = rows.slice(0, pageSize);

  return {
    items: pageRows.map(toReviewItem),
    nextCursor: hasNextPage ? pageRows[pageRows.length - 1].id : null,
    summary,
  };
}

function toReviewItem(row: ReviewRow): ReviewItem {
  return {
    id: row.id,
    rating: row.rating,
    comment: row.comment,
    createdAt: row.created_at,
    firstName: row.accounts.first_name,
    lastName: row.accounts.last_name,
  };
}

async function findCursorCreatedAt(
  productId: string,
  cursor: string,
): Promise<string | null> {
  const { data, error } = await supabaseAdmin
    .from("reviews")
    .select("created_at")
    .eq("id", cursor)
    .eq("product_id", productId)
    .maybeSingle();

  if (error) {
    throw new Error(`Falha ao localizar o cursor: ${error.message}`);
  }
  if (!data) {
    return null;
  }

  // Normaliza para ISO com "Z", sem "+" (que viraria espaço na query string).
  return new Date(data.created_at).toISOString();
}

async function fetchAllRatings(productId: string): Promise<number[]> {
  const ratings: number[] = [];

  for (let from = 0; ; from += RATINGS_PAGE_SIZE) {
    const { data, error } = await supabaseAdmin
      .from("reviews")
      .select("rating")
      .eq("product_id", productId)
      .order("id", { ascending: true })
      .range(from, from + RATINGS_PAGE_SIZE - 1);

    if (error) {
      throw new Error(`Falha ao calcular a média: ${error.message}`);
    }

    const page = data ?? [];
    ratings.push(...page.map((row) => row.rating));

    if (page.length < RATINGS_PAGE_SIZE) {
      return ratings;
    }
  }
}
