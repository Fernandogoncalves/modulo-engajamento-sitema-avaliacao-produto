# Avaliação de Produto

## Escopo
Front-End, Back-End, Banco de Dados

## Contexto
Pessoas com conta na plataforma avaliam produtos com uma nota de 1 a 5 estrelas e um comentário opcional. Outras pessoas consultam as avaliações de um produto e a média das notas. Esta é a principal funcionalidade de engajamento do módulo.

Os produtos não têm tabela própria nesta entrega. Um produto é identificado por `product_id` (texto), que é a referência do produto no sistema de origem.

**Dependência:** a funcionalidade `sign-in` precisa estar concluída, porque usa `getSessionAccountId()` para saber quem está avaliando.

## Requisitos funcionais
1. Criar a tabela `reviews` com:
    1. `id`: text, gerado com `nanoid` na camada de API
    2. `account_id`: text, referência a `accounts.id`
    3. `product_id`: text, obrigatório
    4. `rating`: smallint, obrigatório, entre 1 e 5
    5. `comment`: text, opcional, máximo de 1000 caracteres
    6. `created_at`: timestamp
    7. `updated_at`: timestamp
    8. Restrição de unicidade em (`account_id`, `product_id`): uma avaliação por conta por produto.
2. `POST /api/v1/reviews` cria uma avaliação com o corpo em JSON: `{ "productId": string, "rating": number, "comment"?: string }`.
    1. A conta é obtida da sessão (`getSessionAccountId()`), nunca do corpo da requisição.
    2. Respostas: `201` com a avaliação criada; `400` para dados inválidos (com `issues`); `401` sem sessão válida; `409` se a conta já avaliou o produto; `500` para erro interno.
3. `GET /api/v1/products/[productId]/reviews` lista as avaliações do produto, da mais recente para a mais antiga.
    1. Paginação por `limit` (padrão 20, máximo 50) e `cursor` (o `id` da última avaliação recebida).
    2. Resposta `200` com `{ "items": [...], "nextCursor": string | null, "summary": { "count": number, "average": number | null } }`.
    3. Cada item tem `id`, `rating`, `comment`, `createdAt`, `firstName` e `lastName` do autor. Nunca devolver `email`, `password` ou `salt`.
    4. `average` é a média das notas com uma casa decimal, ou `null` se o produto não tem avaliações.
    5. Essa rota é pública (não exige sessão).
4. Página `/produtos/[productId]/avaliacoes` mostra:
    1. A média e a quantidade de avaliações no topo.
    2. A lista de avaliações.
    3. Um formulário de avaliação (5 estrelas + comentário) para contas logadas. Para visitantes, o formulário é substituído por um link para `/auth/sign-in`.
5. Mostrar erros de `400`, `401`, `409` e `500` em um alert vermelho no formulário.
6. Em caso de sucesso, mostrar a nova avaliação na lista sem recarregar a página.

## Requisitos não funcionais
- Segurança:
    - A conta autora vem sempre da sessão no servidor.
    - Dados de contas expostos na listagem se limitam a nome e sobrenome.
    - Todo texto de comentário é tratado como texto puro (sem HTML).
- UI/UX: estrelas claras e acessíveis (navegáveis por teclado, com rótulo para leitores de tela), layout moderno e consistente com o restante da plataforma.
- Performance: a listagem da primeira página deve responder em até 500 ms no p95 com 10 000 avaliações por produto. Há índice em (`product_id`, `created_at` desc).

## Você deve
- Criar a migration `supabase/migrations/<timestamp>_create_reviews_table.sql` com a tabela, a restrição de unicidade, a chave estrangeira para `accounts` e o índice.
- Criar a rota `POST /api/v1/reviews` e a rota `GET /api/v1/products/[productId]/reviews`.
- Criar as validações em `src/lib/validations/review.ts` (zod) e a lógica de negócio em `src/server/review/`.
- Criar a página `/produtos/[productId]/avaliacoes`.

## Você não deve
- Implementar edição ou exclusão de avaliações.
- Implementar moderação, denúncia ou resposta do vendedor.
- Implementar upload de imagens nas avaliações.
- Implementar tabela de produtos, cadastro de produtos ou ranking de produtos.
- Implementar cálculo de média em tempo real fora da API (a média vem sempre do servidor).

## Tecnologias (Stack)
React.js, Next.js, React-Hook-Form, zod, Shadcn, TailwindCSS, Supabase, nanoid, `getSessionAccountId()` da funcionalidade `sign-in`.

## Critérios de aceitação
- Uma conta logada envia uma avaliação com nota de 1 a 5 e comentário opcional, e recebe `201`.
- Sem sessão, `POST /api/v1/reviews` responde `401`.
- Uma segunda avaliação da mesma conta para o mesmo produto responde `409`.
- Nota fora de 1 a 5 ou comentário com mais de 1000 caracteres responde `400`.
- `GET /api/v1/products/[productId]/reviews` responde com as avaliações mais recentes primeiro, paginadas com `cursor`, e com `summary.average` arredondado para uma casa decimal.
- Produto sem avaliações responde `items: []` e `average: null`.
- A página mostra média, contagem, lista e formulário (ou link para login, para visitantes).
- Após enviar uma avaliação com sucesso, ela aparece na lista sem recarregar a página.

## Resultado
- Pessoas conseguem avaliar produtos e consultar as avaliações e a média de cada produto.
