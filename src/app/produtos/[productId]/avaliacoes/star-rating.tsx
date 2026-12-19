"use client";

import { Star } from "lucide-react";

const RATINGS = [1, 2, 3, 4, 5] as const;

type StarRatingProps = {
  value: number;
  onChange: (rating: number) => void;
  disabled?: boolean;
};

/** Seletor de 1 a 5 estrelas. Cada estrela é um botão focável, com rótulo para leitores de tela. */
export function StarRating({
  value,
  onChange,
  disabled = false,
}: StarRatingProps) {
  return (
    <fieldset className="flex items-center gap-1 border-0 p-0">
      <legend className="sr-only">Nota</legend>
      {RATINGS.map((rating) => {
        const active = rating <= value;
        const label = rating === 1 ? "1 estrela" : `${rating} estrelas`;

        return (
          <button
            key={rating}
            type="button"
            aria-label={label}
            aria-pressed={rating === value}
            disabled={disabled}
            onClick={() => onChange(rating)}
            className="flex size-10 items-center justify-center rounded-md text-amber-500 transition-colors hover:bg-amber-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50"
          >
            <Star
              aria-hidden="true"
              className={
                active ? "size-6 fill-current" : "size-6 text-muted-foreground"
              }
            />
          </button>
        );
      })}
    </fieldset>
  );
}
