import { productIdSchema } from "@/lib/validations/review";
import { listReviews } from "@/server/review/list-reviews";

const MAX_CURSOR_LENGTH = 255;

export async function GET(
  request: Request,
  { params }: { params: Promise<{ productId: string }> },
) {
  const { productId: rawProductId } = await params;

  const productId = productIdSchema.safeParse(rawProductId);
  if (!productId.success) {
    return Response.json(
      { error: "Identificador do produto inválido" },
      { status: 400 },
    );
  }

  const { searchParams } = new URL(request.url);

  const rawLimit = searchParams.get("limit");
  let limit: number | undefined;
  if (rawLimit !== null) {
    if (!/^\d+$/.test(rawLimit)) {
      return Response.json(
        { error: "O parâmetro limit deve ser um número inteiro" },
        { status: 400 },
      );
    }
    limit = Number(rawLimit);
  }

  const cursor = searchParams.get("cursor");
  if (cursor !== null && cursor.length > MAX_CURSOR_LENGTH) {
    return Response.json({ error: "Cursor inválido" }, { status: 400 });
  }

  try {
    const result = await listReviews({
      productId: productId.data,
      limit,
      cursor,
    });
    return Response.json(result, { status: 200 });
  } catch (error) {
    console.error(error);
    return Response.json(
      { error: "Erro interno ao listar as avaliações" },
      { status: 500 },
    );
  }
}
