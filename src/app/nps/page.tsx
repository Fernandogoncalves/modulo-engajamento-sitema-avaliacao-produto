import type { Metadata } from "next";
import { NpsForm } from "./nps-form";

export const metadata: Metadata = {
  title: "Pesquisa de satisfação",
  description: "Pesquisa anônima de satisfação com a plataforma",
};

export default function NpsPage() {
  return (
    <main className="flex min-h-screen flex-1 items-center justify-center p-6">
      <NpsForm />
    </main>
  );
}
