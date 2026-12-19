"use client";

import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import type {
  ListReviewsResult,
  ReviewItem,
} from "@/server/review/list-reviews";
import { ReviewForm } from "./review-form";

type ReviewSectionProps = {
  productId: string;
  initialResult: ListReviewsResult;
  isLoggedIn: boolean;
};

const dateFormatter = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "long",
  year: "numeric",
  timeZone: "America/Sao_Paulo",
});

function formatAverage(average: number) {
  return average.toFixed(1).replace(".", ",");
}

/**
 * Média, lista de avaliações e formulário. Depois de uma avaliação criada, a lista e a média
 * são lidas de novo da API, para que a média continue vindo sempre do servidor.
 */
export function ReviewSection({
  productId,
  initialResult,
  isLoggedIn,
}: ReviewSectionProps) {
  const [result, setResult] = useState(initialResult);
  const [loadError, setLoadError] = useState<string | null>(null);

  const reviewsUrl = `/api/v1/products/${encodeURIComponent(productId)}/reviews`;

  async function refresh() {
    const response = await fetch(reviewsUrl);
    if (!response.ok) {
      throw new Error("Falha ao atualizar as avaliações");
    }
    setResult(await response.json());
  }

  async function loadMore() {
    if (!result.nextCursor) return;
    setLoadError(null);
    try {
      const response = await fetch(
        `${reviewsUrl}?cursor=${encodeURIComponent(result.nextCursor)}`,
      );
      if (!response.ok) {
        throw new Error("Falha ao carregar mais avaliações");
      }
      const next: ListReviewsResult = await response.json();
      setResult({
        items: [...result.items, ...next.items],
        nextCursor: next.nextCursor,
        summary: next.summary,
      });
    } catch {
      setLoadError(
        "Não foi possível carregar mais avaliações. Tente novamente.",
      );
    }
  }

  const { summary, items, nextCursor } = result;

  return (
    <div className="flex flex-col gap-8">
      <section
        aria-labelledby="review-summary"
        className="flex items-end gap-4"
      >
        <h2 id="review-summary" className="sr-only">
          Resumo das avaliações
        </h2>
        <p className="text-4xl font-semibold text-foreground">
          {summary.average === null ? "—" : formatAverage(summary.average)}
        </p>
        <p className="pb-1 text-sm text-muted-foreground">
          {summary.average === null
            ? "Ainda não há avaliações para este produto."
            : `média de 5 · ${summary.count} ${summary.count === 1 ? "avaliação" : "avaliações"}`}
        </p>
      </section>

      {isLoggedIn ? (
        <ReviewForm productId={productId} onCreated={refresh} />
      ) : (
        <p className="rounded-lg border bg-card p-4 text-sm text-muted-foreground">
          <Link
            href="/auth/sign-in"
            className="font-medium text-primary underline underline-offset-4"
          >
            Entrar para avaliar este produto
          </Link>
        </p>
      )}

      <section aria-labelledby="review-list" className="flex flex-col gap-4">
        <h2
          id="review-list"
          className="text-base font-semibold text-foreground"
        >
          Avaliações
        </h2>

        {items.length === 0 && (
          <p className="text-sm text-muted-foreground">
            Nenhuma avaliação ainda.
          </p>
        )}

        <ul className="flex flex-col gap-3">
          {items.map((item) => (
            <ReviewCard key={item.id} item={item} />
          ))}
        </ul>

        {loadError && (
          <p role="alert" className="text-sm text-destructive">
            {loadError}
          </p>
        )}

        {nextCursor && (
          <Button variant="outline" onClick={loadMore} className="self-start">
            Carregar mais avaliações
          </Button>
        )}
      </section>
    </div>
  );
}

function ReviewCard({ item }: { item: ReviewItem }) {
  return (
    <li className="flex flex-col gap-2 rounded-lg border bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="font-medium text-foreground">
          {item.firstName} {item.lastName}
        </span>
        <time dateTime={item.createdAt} className="text-muted-foreground">
          {dateFormatter.format(new Date(item.createdAt))}
        </time>
      </div>
      <p className="text-amber-500" aria-hidden="true">
        {"★".repeat(item.rating)}
        <span className="text-muted-foreground/40">
          {"★".repeat(5 - item.rating)}
        </span>
      </p>
      <span className="sr-only">{item.rating} de 5 estrelas</span>
      {item.comment && (
        <p className="whitespace-pre-line text-sm text-foreground">
          {item.comment}
        </p>
      )}
    </li>
  );
}
