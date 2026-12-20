"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  type ProductFeedbackInput,
  productFeedbackSchema,
} from "@/lib/validations/product-feedback";
import { StarRating } from "../avaliacoes/star-rating";

// Entrada do formulário (score começa em 0, sem nota escolhida); o envio recebe a saída do schema.
type FeedbackFormValues = z.input<typeof productFeedbackSchema>;

type FeedbackFormProps = {
  productId: string;
};

const errorClass = "text-sm text-destructive";

export function FeedbackForm({ productId }: FeedbackFormProps) {
  const [serverError, setServerError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const defaultValues: FeedbackFormValues = {
    productId,
    score: 0,
    comment: "",
  };

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FeedbackFormValues, unknown, ProductFeedbackInput>({
    resolver: zodResolver(productFeedbackSchema),
    defaultValues,
  });

  const score = watch("score");

  async function onSubmit(values: ProductFeedbackInput) {
    setServerError(null);
    setSent(false);

    try {
      const response = await fetch("/api/v1/feedbacks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });

      if (response.status === 201) {
        reset(defaultValues);
        setSent(true);
        return;
      }

      const data = await response.json().catch(() => null);
      setServerError(
        data?.error ?? "Não foi possível enviar o feedback. Tente novamente.",
      );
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
      <h2 className="text-base font-semibold text-foreground">Seu feedback</h2>

      {serverError && (
        <Alert
          variant="destructive"
          className="border-destructive/40 bg-destructive/5"
        >
          <AlertTitle>Não foi possível enviar o feedback</AlertTitle>
          <AlertDescription>{serverError}</AlertDescription>
        </Alert>
      )}

      {sent && (
        <p className="text-sm font-medium text-foreground">
          Feedback enviado. Obrigado!
        </p>
      )}

      <div className="flex flex-col gap-1">
        <span className="text-sm font-medium text-foreground">Nota</span>
        <StarRating
          value={score}
          disabled={isSubmitting}
          onChange={(value) =>
            setValue("score", value, { shouldValidate: true })
          }
        />
        {errors.score && <p className={errorClass}>{errors.score.message}</p>}
      </div>

      <div className="flex flex-col gap-1">
        <Label
          htmlFor="feedback-comment"
          className="text-sm font-medium text-foreground"
        >
          Comentário
        </Label>
        <textarea
          id="feedback-comment"
          rows={4}
          maxLength={500}
          disabled={isSubmitting}
          className="rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary"
          {...register("comment")}
        />
        {errors.comment && (
          <p className={errorClass}>{errors.comment.message}</p>
        )}
      </div>

      <Button type="submit" disabled={isSubmitting}>
        Enviar feedback
      </Button>
    </form>
  );
}
