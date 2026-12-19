import { signInSchema } from "@/lib/validations/sign-in";
import { InvalidCredentialsError, signIn } from "@/server/account/sign-in";
import { createSession } from "@/server/session";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json(
      { error: "Corpo da requisição inválido" },
      { status: 400 },
    );
  }

  const parsed = signInSchema.safeParse(body);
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
    const account = await signIn(parsed.data);
    await createSession(account.id);
    return Response.json(account, { status: 200 });
  } catch (error) {
    if (error instanceof InvalidCredentialsError) {
      return Response.json({ error: error.message }, { status: 401 });
    }
    console.error(error);
    return Response.json(
      { error: "Erro interno ao entrar na conta" },
      { status: 500 },
    );
  }
}
