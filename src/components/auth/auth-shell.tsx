import {
  Bot,
  Calculator,
  ChartColumn,
  ClipboardList,
  FileSearch,
  type LucideIcon,
  MessageSquareText,
  Puzzle,
  Scale,
} from "lucide-react";
import type * as React from "react";

type Statement = {
  /** Primeira parte do enunciado, na cor do papel. */
  lead: string;
  /** Segunda parte do enunciado, em destaque ocre. */
  highlight: string;
};

type AuthShellProps = {
  statement: Statement;
  children: React.ReactNode;
};

const products: { name: string; description: string; icon: LucideIcon }[] = [
  {
    name: "AI Claude",
    description: "Assistente inteligente para funcionários.",
    icon: MessageSquareText,
  },
  {
    name: "AI Agents",
    description: "Agentes que executam tarefas por você.",
    icon: Bot,
  },
  {
    name: "AI RAG",
    description: "Consulta documentos e conhecimento interno.",
    icon: FileSearch,
  },
  {
    name: "AI Skills",
    description: "Skills especializadas para processos.",
    icon: Puzzle,
  },
  {
    name: "AI Analytics",
    description: "Análise, previsão e recomendações.",
    icon: ChartColumn,
  },
];

// Casos de uso ilustrativos: descrevem aplicações, não depoimentos de clientes.
const useCases: { title: string; description: string; icon: LucideIcon }[] = [
  {
    title: "Escritórios de advocacia",
    description:
      "Consulte contratos e documentos internos em linguagem natural.",
    icon: Scale,
  },
  {
    title: "Escritórios contábeis",
    description:
      "Analise indicadores e receba recomendações a partir dos seus dados.",
    icon: Calculator,
  },
];

/**
 * Composição das telas de autenticação em duas colunas, com topo alinhado.
 * No painel petróleo, todos os textos ficam alinhados à esquerda: marca,
 * enunciado em duas cores, produtos e casos de uso. À direita, o cartão do
 * formulário. Em telas pequenas as colunas empilham, painel primeiro.
 */
export function AuthShell({ statement, children }: AuthShellProps) {
  return (
    <main className="flex min-h-dvh flex-1 flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:grid-rows-[1fr]">
      <aside className="auth-dots flex flex-col justify-start gap-10 bg-primary px-6 py-12 text-left text-primary-foreground sm:px-10 lg:gap-5 lg:px-16 lg:py-6">
        <div className="flex flex-col items-start gap-6 lg:gap-5">
          <p className="flex items-center gap-2 text-base font-medium text-primary-foreground lg:text-sm">
            <ClipboardList className="size-5 text-accent" aria-hidden="true" />
            Avaliação de Produto
          </p>

          <div className="flex flex-col items-start gap-4">
            <p className="text-balance text-2xl font-semibold leading-snug tracking-tight sm:text-3xl lg:text-[1.75rem]">
              {statement.lead}{" "}
              <span className="text-accent">{statement.highlight}</span>
            </p>
            <span
              aria-hidden="true"
              className="rule-draw block h-[3px] w-14 bg-accent"
            />
          </div>

          <ul className="flex w-fit flex-col gap-4 lg:gap-2.5">
            {products.map(({ name, description, icon: Icon }) => (
              <li key={name} className="flex items-center gap-4">
                <span
                  aria-hidden="true"
                  className="flex size-11 shrink-0 items-center justify-center rounded-md border border-primary-foreground/25 bg-primary-foreground/15 lg:size-9"
                >
                  <Icon
                    className="size-6 text-accent lg:size-4"
                    aria-hidden="true"
                  />
                </span>
                <span className="flex flex-col gap-0.5">
                  <span className="text-base font-medium lg:text-sm">
                    {name}
                  </span>
                  <span className="whitespace-nowrap text-sm text-primary-foreground/70 lg:text-xs">
                    {description}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <ul className="flex w-full flex-col gap-3">
          {useCases.map(({ title, description, icon: Icon }) => (
            <li
              key={title}
              className="flex items-start gap-4 rounded-md border border-primary-foreground/20 bg-primary-foreground/10 p-5 lg:p-4"
            >
              <span
                aria-hidden="true"
                className="flex size-12 shrink-0 items-center justify-center rounded-md border border-primary-foreground/25 bg-primary-foreground/15 lg:size-11"
              >
                <Icon
                  className="size-6 text-accent lg:size-5"
                  aria-hidden="true"
                />
              </span>
              <span className="flex flex-col gap-1.5 text-left">
                <span className="text-base font-medium lg:text-sm">
                  {title}
                </span>
                <span className="text-base leading-relaxed text-primary-foreground/80 lg:text-sm">
                  {description}
                </span>
              </span>
            </li>
          ))}
        </ul>
      </aside>

      <div className="flex flex-1 items-center justify-center px-6 py-12 sm:px-10 lg:items-center lg:justify-center lg:px-16 lg:py-10">
        <div className="w-full max-w-md p-6 sm:p-8 lg:p-6">{children}</div>
      </div>
    </main>
  );
}
