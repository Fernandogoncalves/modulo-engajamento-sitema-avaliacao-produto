"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { npsSchema } from "@/lib/validations/nps";

const SCORES = Array.from({ length: 11 }, (_, index) => index);

const QUESTION =
  "Em uma escala de 0 a 10, qual a chance de você recomendar esta plataforma a um colega?";

const GENERIC_ERROR = "Não foi possível enviar sua resposta. Tente novamente.";

export function NpsForm() {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const [redirecting, setRedirecting] = useState(false);
  // Trava síncrona: evita dois envios em um mesmo duplo clique, antes do re-render.
  const submittingRef = useRef(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(npsSchema),
    defaultValues: { comment: "" },
  });

  const selectedScore = watch("score") as number | undefined;
  const isBusy = isSubmitting || redirecting;

  async function onSubmit(values: { score: number; comment: string | null }) {
    if (submittingRef.current) return;
    submittingRef.current = true;
    setServerError(null);

    let succeeded = false;
    try {
      const response = await fetch("/api/v1/nps", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });

      if (response.status === 201) {
        succeeded = true;
        setRedirecting(true);
        router.push("/nps/obrigado");
        return;
      }

      const data = (await response.json().catch(() => null)) as {
        error?: unknown;
      } | null;
      setServerError(
        typeof data?.error === "string" ? data.error : GENERIC_ERROR,
      );
    } catch {
      setServerError(GENERIC_ERROR);
    } finally {
      if (!succeeded) submittingRef.current = false;
    }
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="flex w-full max-w-xl flex-col gap-6"
    >
      <fieldset className="flex flex-col gap-3">
        <legend className="mb-3 text-xl font-semibold text-foreground">
          {QUESTION}
        </legend>
        <div className="grid grid-cols-6 gap-2 sm:grid-cols-11">
          {SCORES.map((score) => {
            const selected = selectedScore === score;
            return (
              <button
                key={score}
                type="button"
                aria-label={`Nota ${score} de 10`}
                aria-pressed={selected}
                disabled={isBusy}
                onClick={() =>
                  setValue("score", score, {
                    shouldValidate: true,
                    shouldDirty: true,
                  })
                }
                className={`flex size-10 items-center justify-center rounded-md border text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50 ${
                  selected
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-input bg-background text-foreground hover:bg-muted"
                }`}
              >
                {score}
              </button>
            );
          })}
        </div>
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>Nada provável</span>
          <span>Muito provável</span>
        </div>
      </fieldset>

      <div className="flex flex-col gap-2">
        <Label htmlFor="nps-comment" className="text-sm font-medium">
          Comentário (opcional)
        </Label>
        <textarea
          id="nps-comment"
          rows={4}
          disabled={isBusy}
          aria-invalid={errors.comment ? true : undefined}
          className="w-full rounded-md border border-input bg-background px-3 py-2 text-base outline-none focus-visible:ring-2 focus-visible:ring-primary aria-invalid:border-destructive md:text-sm"
          {...register("comment")}
        />
        {errors.comment && (
          <p className="text-sm text-destructive">{errors.comment.message}</p>
        )}
      </div>

      {serverError && (
        <Alert variant="destructive">
          <AlertTitle>Não foi possível enviar</AlertTitle>
          <AlertDescription>{serverError}</AlertDescription>
        </Alert>
      )}

      <Button
        type="submit"
        disabled={selectedScore === undefined || isBusy}
        className="h-10"
      >
        Enviar
      </Button>
    </form>
  );
}
