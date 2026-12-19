"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  type CreateReviewInput,
  createReviewSchema,
} from "@/lib/validations/review";
import { StarRating } from "./star-rating";

// Entrada do formulário (comment pode faltar); o envio recebe a saída do schema (comment null).
type ReviewFormValues = z.input<typeof createReviewSchema>;

type ReviewFormProps = {
  productId: string;
  onCreated: () => Promise<void>;
};

type ServerIssue = { path: string; message: string };

const errorClass = "text-sm text-destructive";

export function ReviewForm({ productId, onCreated }: ReviewFormProps) {
  const [serverError, setServerError] = useState<string | null>(null);
  const [serverIssues, setServerIssues] = useState<ServerIssue[]>([]);

  const defaultValues: ReviewFormValues = {
    productId,
    rating: 0,
    comment: "",
  };

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ReviewFormValues, unknown, CreateReviewInput>({
    resolver: zodResolver(createReviewSchema),
    defaultValues,
  });

  const rating = watch("rating");

  async function onSubmit(values: CreateReviewInput) {
    setServerError(null);
    setServerIssues([]);

    try {
      const response = await fetch("/api/v1/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });

      if (response.status === 201) {
        reset(defaultValues);
        await onCreated();
        return;
      }

      const data = await response.json().catch(() => null);
      setServerError(
        data?.error ?? "Não foi possível salvar a avaliação. Tente novamente.",
      );
      if (Array.isArray(data?.issues)) {
        setServerIssues(data.issues);
      }
    } catch {
      setServerError("Falha de comunicação com o servidor. Tente novamente.");
    }
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="flex flex-col gap-4 rounded-lg border bg-card p-4"
    >
      <h2 className="text-base font-semibold text-foreground">Sua avaliação</h2>

      {serverError && (
        <Alert
          variant="destructive"
          className="border-destructive/40 bg-destructive/5"
        >
          <AlertTitle>Não foi possível enviar a avaliação</AlertTitle>
          <AlertDescription>
            {serverError}
            {serverIssues.length > 0 && (
              <ul className="mt-1 list-disc pl-4">
                {serverIssues.map((issue) => (
                  <li key={`${issue.path}-${issue.message}`}>
                    {issue.message}
                  </li>
                ))}
              </ul>
            )}
          </AlertDescription>
        </Alert>
      )}

      <div className="flex flex-col gap-1">
        <span className="text-sm font-medium text-foreground">Nota</span>
        <StarRating
          value={rating}
          disabled={isSubmitting}
          onChange={(value) =>
            setValue("rating", value, { shouldValidate: true })
          }
        />
        {errors.rating && <p className={errorClass}>{errors.rating.message}</p>}
      </div>

      <div className="flex flex-col gap-1">
        <Label
          htmlFor="review-comment"
          className="text-sm font-medium text-foreground"
        >
          Comentário (opcional)
        </Label>
        <textarea
          id="review-comment"
          rows={4}
          maxLength={1000}
          disabled={isSubmitting}
          className="rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary"
          {...register("comment")}
        />
        {errors.comment && (
          <p className={errorClass}>{errors.comment.message}</p>
        )}
      </div>

      <Button type="submit" disabled={isSubmitting}>
        Enviar avaliação
      </Button>
    </form>
  );
}
