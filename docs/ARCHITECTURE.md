# Arquitetura do Projeto

## Front-End
- Next.js: Framework para criação e gestão de interfaces + APIs
- React.js: Biblioteca para criação e componentização de interfaces
- Biome: Validação/formatação/correção de código (lint)
- TailwindCSS: Estilização
- Date-FNS: Manipulação de data/hora
- Shadcn: Componetização base (desingn system)
- Raact Query: Criação e gestão de queries para ler dados da API e mutations para alterar dados.

## Back-End
- TypeScript: Linguagem principalmente de desenvolvimento com tipagem
- Next.js: Framework para criação e gestão de interfaces + APIs
- bcryptjs: Geração de salt + hash da senha com bcrypt (custo 12) (https://www.npmjs.com/package/bcryptjs). Não usamos o módulo `crypto` nativo do Node.
- Mastra.ai: Criação e customização de agentes internos
- TRPC: Gestão de endpoints

## Banco de dados
Supabase: PostgreSQL

## Infraestutura
Vercel: Hospedar tanto o servidor (API) quanto cliente (SPA)

## Automação
N8N: Criação de fluxos automatizados