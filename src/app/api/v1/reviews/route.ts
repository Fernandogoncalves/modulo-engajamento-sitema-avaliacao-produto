import { createReviewSchema } from "@/lib/validations/review";
import {
  createReview,
  ReviewAlreadyExistsError,
} from "@/server/review/create-review";
import { getSessionAccountId } from "@/server/session";

export async function POST(request: Request) {
  // A autora vem sempre da sessão, nunca do corpo da requisição.
  const accountId = await getSessionAccountId();
  if (!accountId) {
    return Response.json(
      { error: "Sessão inválida ou ausente" },
      { status: 401 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json(
      { error: "Corpo da requisição inválido" },
      { status: 400 },
    );
  }

  const parsed = createReviewSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      {
        error: "Dados inválidos",
        issues: parsed.error.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      },
      { status: 400 },
    );
  }

  try {
    const review = await createReview(accountId, parsed.data);
    return Response.json({ review }, { status: 201 });
  } catch (error) {
    if (error instanceof ReviewAlreadyExistsError) {
      return Response.json({ error: error.message }, { status: 409 });
    }
    console.error(error);
    return Response.json(
      { error: "Erro interno ao salvar a avaliação" },
      { status: 500 },
    );
  }
}
