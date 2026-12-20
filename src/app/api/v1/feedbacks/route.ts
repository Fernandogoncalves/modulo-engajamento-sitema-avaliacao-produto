import { productFeedbackSchema } from "@/lib/validations/product-feedback";
import {
  createProductFeedback,
  ProductNotFoundError,
} from "@/server/product-feedback/create-product-feedback";
import { getSessionAccountId } from "@/server/session";

export async function POST(request: Request) {
  // O autor vem sempre da sessão, nunca do corpo da requisição.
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

  const parsed = productFeedbackSchema.safeParse(body);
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
    const feedback = await createProductFeedback(accountId, parsed.data);
    return Response.json({ feedback }, { status: 201 });
  } catch (error) {
    if (error instanceof ProductNotFoundError) {
      return Response.json({ error: error.message }, { status: 404 });
    }
    console.error(error);
    return Response.json(
      { error: "Erro interno ao salvar o feedback" },
      { status: 500 },
    );
  }
}
