export type ReviewSummary = {
  count: number;
  average: number | null;
};

// Média das notas com uma casa decimal; null quando não há avaliações.
export function computeSummary(ratings: number[]): ReviewSummary {
  if (ratings.length === 0) {
    return { count: 0, average: null };
  }

  const sum = ratings.reduce((total, rating) => total + rating, 0);
  const average = Math.round((sum / ratings.length) * 10) / 10;

  return { count: ratings.length, average };
}
