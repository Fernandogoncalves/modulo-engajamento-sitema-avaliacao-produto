import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export default function SignUpSuccessPage() {
  return (
    <main className="flex flex-1 items-center justify-center bg-muted/40 p-6">
      <div className="flex w-full max-w-lg flex-col items-center gap-6 rounded-2xl border bg-background p-8 text-center shadow-sm">
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-semibold tracking-tight">
            Conta criada com sucesso!
          </h1>
          <p className="text-sm text-muted-foreground">
            Sua conta já está pronta para uso.
          </p>
        </div>
        <Link href="/auth/sign-up" className={buttonVariants({ size: "lg" })}>
          Voltar
        </Link>
      </div>
    </main>
  );
}
