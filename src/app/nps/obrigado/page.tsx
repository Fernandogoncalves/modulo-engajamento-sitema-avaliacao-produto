import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Obrigado",
  description: "Obrigado por participar da pesquisa de satisfação",
};

export default function NpsThankYouPage() {
  return (
    <main className="flex min-h-screen flex-1 items-center justify-center p-6">
      <div className="flex max-w-md flex-col gap-2 text-center">
        <h1 className="text-xl font-semibold text-foreground">
          Obrigado pela sua participação!
        </h1>
        <p className="text-sm text-muted-foreground">
          Sua resposta foi registrada de forma anônima e nos ajuda a melhorar a
          plataforma.
        </p>
      </div>
    </main>
  );
}
