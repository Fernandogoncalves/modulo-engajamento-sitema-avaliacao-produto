import { AuthShell } from "@/components/auth/auth-shell";
import { SignUpForm } from "./sign-up-form";

export default function SignUpPage() {
  return (
    <AuthShell statement={{ lead: "Sua opinião", highlight: "começa aqui." }}>
      <header className="mb-6 text-left">
        <h1 className="text-xl font-semibold leading-snug tracking-tight text-foreground sm:text-2xl lg:text-xl">
          Criar conta
        </h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Preencha os dados abaixo para começar.
        </p>
      </header>
      <SignUpForm />
    </AuthShell>
  );
}
