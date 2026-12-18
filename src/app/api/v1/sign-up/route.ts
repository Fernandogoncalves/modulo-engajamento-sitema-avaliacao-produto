import { signUpSchema } from "@/lib/validations/sign-up";
import { EmailAlreadyRegisteredError, signUp } from "@/server/account/sign-up";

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

  const parsed = signUpSchema.safeParse(body);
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
    const account = await signUp(parsed.data);
    return Response.json(
      { id: account.id, email: account.email },
      { status: 201 },
    );
  } catch (error) {
    if (error instanceof EmailAlreadyRegisteredError) {
      return Response.json({ error: error.message }, { status: 409 });
    }
    console.error(error);
    return Response.json(
      { error: "Erro interno ao criar a conta" },
      { status: 500 },
    );
  }
}
