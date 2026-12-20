import { npsSchema } from "@/lib/validations/nps";
import { saveNpsResponse } from "@/server/nps/save-nps-response";

// Limite do corpo da requisição: evita payloads grandes.
const MAX_BODY_BYTES = 4096;

// Lê o corpo em streaming e para ao passar do limite, sem carregar o corpo inteiro na memória.
// Devolve null quando o corpo é maior que maxBytes.
async function readBodyWithLimit(
  request: Request,
  maxBytes: number,
): Promise<string | null> {
  if (!request.body) {
    return "";
  }

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;

    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }

  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(bytes);
}

export async function POST(request: Request) {
  // Checagem rápida pelo header; o header pode faltar, então o tamanho real é conferido abaixo.
  const declaredLength = request.headers.get("content-length");
  if (declaredLength !== null && Number(declaredLength) > MAX_BODY_BYTES) {
    return Response.json(
      { error: "Corpo da requisição grande demais" },
      { status: 413 },
    );
  }

  let raw: string | null;
  try {
    raw = await readBodyWithLimit(request, MAX_BODY_BYTES);
  } catch {
    return Response.json(
      { error: "Corpo da requisição inválido" },
      { status: 400 },
    );
  }

  if (raw === null) {
    return Response.json(
      { error: "Corpo da requisição grande demais" },
      { status: 413 },
    );
  }

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return Response.json(
      { error: "Corpo da requisição inválido" },
      { status: 400 },
    );
  }

  const parsed = npsSchema.safeParse(body);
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
    const { id } = await saveNpsResponse(parsed.data);
    return Response.json({ id }, { status: 201 });
  } catch (error) {
    console.error(error);
    return Response.json(
      { error: "Erro interno ao salvar a resposta" },
      { status: 500 },
    );
  }
}
