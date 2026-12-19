import { notFound } from "next/navigation";
import { Suspense } from "react";
import { productIdSchema } from "@/lib/validations/review";
import { listReviews } from "@/server/review/list-reviews";
import { getSessionAccountId } from "@/server/session";
import { ReviewSection } from "./review-section";

export default function ProductReviewsPage({
  params,
}: {
  params: Promise<{ productId: string }>;
}) {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-8 px-4 py-10">
      <header>
        <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
          Avaliações do produto
        </h1>
      </header>
      <Suspense
        fallback={
          <p className="text-sm text-muted-foreground">
            Carregando avaliações…
          </p>
        }
      >
        <ProductReviews params={params} />
      </Suspense>
    </main>
  );
}

// Dados dinâmicos (params, sessão e listagem) ficam aqui dentro para o Suspense
// funcionar com cacheComponents: true.
async function ProductReviews({
  params,
}: {
  params: Promise<{ productId: string }>;
}) {
  const { productId: rawProductId } = await params;

  const productId = productIdSchema.safeParse(rawProductId);
  if (!productId.success) {
    notFound();
  }

  const [result, accountId] = await Promise.all([
    listReviews({ productId: productId.data }),
    getSessionAccountId(),
  ]);

  return (
    <ReviewSection
      productId={productId.data}
      initialResult={result}
      isLoggedIn={accountId !== null}
    />
  );
}
