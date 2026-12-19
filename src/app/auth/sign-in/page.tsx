import { AuthShell } from "@/components/auth/auth-shell";
import { SignInForm } from "./sign-in-form";

export default function SignInPage() {
  return (
    <AuthShell
      statement={{
        lead: "Bem-vindo de volta,",
        highlight: "entre na sua conta.",
      }}
    >
      <header className="mb-6 text-left">
        <h1 className="text-xl font-semibold leading-snug tracking-tight text-foreground sm:text-2xl lg:text-xl">
          Entrar
        </h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Informe seu e-mail e senha para acessar a plataforma.
        </p>
      </header>
      <SignInForm />
    </AuthShell>
  );
}
