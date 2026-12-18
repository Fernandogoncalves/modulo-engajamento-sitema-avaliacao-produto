import { SignUpForm } from "./sign-up-form";

export default function SignUpPage() {
  return (
    <main className="flex flex-1 items-center justify-center bg-muted/40 p-6">
      <div className="w-full max-w-lg rounded-2xl border bg-background p-8 shadow-sm">
        <header className="mb-8 flex flex-col gap-2">
          <h1 className="text-2xl font-semibold tracking-tight">Criar conta</h1>
          <p className="text-sm text-muted-foreground">
            Preencha os dados abaixo para começar.
          </p>
        </header>
        <SignUpForm />
      </div>
    </main>
  );
}
