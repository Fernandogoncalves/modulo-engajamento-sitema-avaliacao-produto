import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { productIdSchema } from "@/lib/validations/review";
import { getSessionAccountId } from "@/server/session";
import { FeedbackForm } from "./feedback-form";

export default function ProductFeedbackPage({
  params,
}: {
  params: Promise<{ productId: string }>;
}) {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-8 px-4 py-10">
      <header>
        <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
          Feedback do produto
        </h1>
      </header>
      <Suspense
        fallback={<p className="text-sm text-muted-foreground">Carregando…</p>}
      >
        <FeedbackSection params={params} />
      </Suspense>
    </main>
  );
}

// Dados dinâmicos (params e sessão) ficam aqui dentro para o Suspense funcionar com cacheComponents: true.
async function FeedbackSection({
  params,
}: {
  params: Promise<{ productId: string }>;
}) {
  const { productId: rawProductId } = await params;

  const productId = productIdSchema.safeParse(rawProductId);
  if (!productId.success) {
    notFound();
  }

  const accountId = await getSessionAccountId();

  if (!accountId) {
    return (
      <p className="text-sm text-muted-foreground">
        <Link
          href="/auth/sign-in"
          className="font-medium text-foreground underline-offset-4 hover:underline"
        >
          Entre na sua conta
        </Link>{" "}
        para enviar um feedback.
      </p>
    );
  }

  return <FeedbackForm productId={productId.data} />;
}
