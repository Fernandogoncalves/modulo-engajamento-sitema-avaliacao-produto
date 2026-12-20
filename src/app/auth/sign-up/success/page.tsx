import { Check, ClipboardList } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export default function SignUpSuccessPage() {
  return (
    <main className="flex min-h-dvh flex-1 flex-col px-6 py-10 sm:px-10 lg:py-8">
      <p className="flex items-center gap-2 text-base font-medium text-foreground lg:text-sm">
        <ClipboardList className="size-5 text-primary" aria-hidden="true" />
        Avaliação de Produto
      </p>

      <div className="flex flex-1 items-center justify-center">
        <div className="flex w-full max-w-md flex-col items-center gap-8 text-center lg:gap-6">
          <span
            aria-hidden="true"
            className="flex size-20 items-center justify-center rounded-full border-2 border-primary bg-transparent lg:size-16"
          >
            <Check
              className="size-9 text-primary lg:size-8"
              aria-hidden="true"
            />
          </span>

          <header className="flex flex-col gap-2">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl lg:text-2xl">
              Conta criada com sucesso!
            </h1>
            <p className="text-base text-muted-foreground lg:text-sm">
              Sua conta já está pronta para uso.
            </p>
          </header>

          <Link
            href="/auth/sign-up"
            className={buttonVariants({
              className:
                "h-11 w-full max-w-xs rounded-md text-base lg:h-10 lg:text-sm",
            })}
          >
            Criar outra conta
          </Link>
        </div>
      </div>
    </main>
  );
}
