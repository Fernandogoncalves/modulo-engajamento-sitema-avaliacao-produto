# Avaliação de Produto Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Permitir que contas logadas avaliem produtos (nota 1 a 5 + comentário opcional) e consultar avaliações paginadas com média por produto.

**Architecture:** Tabela `reviews` com unicidade por (`account_id`, `product_id`). Validação zod compartilhada. A lógica de negócio fica em `src/server/review/` (criação e listagem), com a média calculada por uma função pura. As rotas REST usam `getSessionAccountId()` (da feature `sign-in`) para identificar a autora. A página de produto é um Server Component que lê a listagem e renderiza um formulário de cliente.

**Tech Stack:** Next.js (App Router), React 19, React-Hook-Form + zod, Supabase (PostgreSQL), nanoid, Vitest + @testing-library/react (pré-requisito).

**Spec:** [specs/avaliacao-produto.md](../../../specs/avaliacao-produto.md)

**Pré-requisito de execução:** a feature `sign-in` concluída (fornece `getSessionAccountId()` em `src/server/session.ts`), e o runner de testes configurado (ver o plano `sign-in`).

## Global Constraints

- Tabela `reviews`: `rating` entre 1 e 5; `comment` até 1000 caracteres; unicidade em (`account_id`, `product_id`).
- Autora vem sempre da sessão no servidor, nunca do corpo da requisição.
- Listagem: `limit` padrão 20, máximo 50; ordem do mais recente para o mais antigo.
- `summary.average` com uma casa decimal, ou `null` sem avaliações.
- Listagem expõe só nome e sobrenome do autor. Nunca `email`, `password` ou `salt`.
- Comentário tratado como texto puro.
- Primeira página da listagem em até 500 ms no p95 com 10 000 avaliações por produto; índice em (`product_id`, `created_at` desc).
- Não implementar: edição, exclusão, moderação, denúncia, upload de imagens, tabela de produtos, ranking.

## Review Focus

1. Comentário contendo HTML ou script (`<img src=x onerror=...>`) aparece como texto na página, não é executado. Coberto na Task 7.
2. Avaliação sem comentário (`comment` ausente ou só espaços) é aceita e gravada como `null`. Coberto na Task 2 e na Task 5.
3. Produto com mais avaliações que o `limit` retorna `nextCursor` e a próxima página não repete itens. Coberto na Task 4 e na Task 6.
4. Produto com uma única avaliação de nota 5 mostra `average` `5.0`, e `null` (não `NaN`) quando não há avaliações. Coberto na Task 4.
5. `productId` muito longo (mais de 255 caracteres) ou com caracteres de controle responde `400`. Coberto na Task 2 e na Task 6.
6. Visitante sem sessão vê a lista e a média, sem formulário, e não recebe erro de renderização. Coberto na Task 7.

---

### Task 1: Migration da tabela `reviews`

**Files:**
- Create: `supabase/migrations/<timestamp>_create_reviews_table.sql`

**Interfaces:**
- Consumes: tabela `public.accounts` (migration existente `20261217000000_create_accounts_table.sql`).
- Produces: tabela `public.reviews` com as colunas `id`, `account_id`, `product_id`, `rating`, `comment`, `created_at`, `updated_at`, usada pelas Tasks 3 e 4.

- [ ] **Step 1: Write the migration**

```sql
create table public.reviews (
  id text primary key,
  account_id text not null references public.accounts(id),
  product_id text not null,
  rating smallint not null check (rating between 1 and 5),
  comment text check (comment is null or char_length(comment) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint reviews_account_product_unique unique (account_id, product_id)
);

create index reviews_product_created_idx on public.reviews (product_id, created_at desc);

alter table public.reviews enable row level security;
```

- [ ] **Step 2: Apply and verify constraints**

Aplicar a migration (Supabase CLI ou MCP). Verificação: inserir duas linhas com mesmo `account_id` e `product_id` deve falhar com `23505`; `rating = 6` deve falhar na checagem. Esperado: ambos os erros, e nenhuma linha extra na tabela.

- [ ] **Step 3: Commit**

```bash
git add supabase/migrations
git commit -m "add reviews table migration"
```

---

### Task 2: Validação da avaliação

**Files:**
- Create: `src/lib/validations/review.ts`
- Test: `src/lib/validations/review.test.ts`

**Interfaces:**
- Consumes: nada.
- Produces: `createReviewSchema` (zod) e `type CreateReviewInput = { productId: string; rating: number; comment: string | null }`, usados pelas Tasks 3, 5 e 7. Na saída do schema, `comment` vazio ou só espaços vira `null`.

- [ ] **Step 1: Write the failing test**

```ts
import { describe, expect, it } from "vitest";
import { createReviewSchema } from "./review";

const base = { productId: "prod_1", rating: 4 };

describe("createReviewSchema", () => {
  it.each([0, 6, 4.5])("rejeita nota %s", (rating) => {
    expect(() => createReviewSchema.parse({ ...base, rating })).toThrow();
  });
  it.each([1, 5])("aceita nota %s", (rating) => {
    expect(createReviewSchema.parse({ ...base, rating }).rating).toBe(rating);
  });
  it("transforma comentário só com espaços em null", () => {
    expect(createReviewSchema.parse({ ...base, comment: "   " }).comment).toBeNull();
  });
  it("aceita comentário ausente como null", () => {
    expect(createReviewSchema.parse(base).comment).toBeNull();
  });
  it("rejeita comentário com mais de 1000 caracteres", () => {
    expect(() => createReviewSchema.parse({ ...base, comment: "a".repeat(1001) })).toThrow();
  });
  it("rejeita productId vazio, longo demais ou com caractere de controle", () => {
    expect(() => createReviewSchema.parse({ ...base, productId: "" })).toThrow();
    expect(() => createReviewSchema.parse({ ...base, productId: "a".repeat(256) })).toThrow();
    expect(() => createReviewSchema.parse({ ...base, productId: "a\u0007b" })).toThrow();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `bun run vitest run src/lib/validations/review.test.ts`
Expected: FAIL com "Cannot find module './review'".

- [ ] **Step 3: Implement `createReviewSchema`**

`productId`: `.trim().min(1).max(255)` e `.refine` que rejeita caracteres de controle (`/[\u0000-\u001f\u007f]/`). `rating`: `z.number().int().min(1).max(5)`. `comment`: `z.string().trim().max(1000).optional().transform(v => v ? v : null)`. Exportar `CreateReviewInput`.

- [ ] **Step 4: Run test to verify it passes**

Run: `bun run vitest run src/lib/validations/review.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/validations/review.ts src/lib/validations/review.test.ts
git commit -m "add review validation schema"
```

---

### Task 3: Serviço de criação (`createReview`)

**Files:**
- Create: `src/server/review/create-review.ts`
- Test: `src/server/review/create-review.test.ts`

**Interfaces:**
- Consumes: `CreateReviewInput` (Task 2); `supabaseAdmin`; `nanoid`.
- Produces: `createReview(accountId: string, input: CreateReviewInput): Promise<{ id: string; productId: string; rating: number; comment: string | null; createdAt: string }>` e a classe `ReviewAlreadyExistsError`, usados pela Task 5.

- [ ] **Step 1: Write the failing test**

Mockar `@/server/supabase` com um `insert(...).select(...).single()` que captura o payload. Testar:

```ts
it("grava account_id vindo do parâmetro e id gerado pelo nanoid", async () => {
  const r = await createReview("acc_1", { productId: "p1", rating: 5, comment: null });
  expect(insertedPayload).toMatchObject({ account_id: "acc_1", product_id: "p1", rating: 5, comment: null });
  expect(insertedPayload.id).toMatch(/^[\w-]{21}$/);
  expect(r.id).toBe(insertedPayload.id);
});
it("lança ReviewAlreadyExistsError quando o erro do banco é 23505", async () => {
  mockError = { code: "23505", message: "duplicate" };
  await expect(createReview("acc_1", { productId: "p1", rating: 5, comment: null })).rejects.toBeInstanceOf(ReviewAlreadyExistsError);
});
it("lança Error genérico para outros erros do banco", async () => {
  mockError = { code: "XX000", message: "boom" };
  await expect(createReview("acc_1", { productId: "p1", rating: 5, comment: null })).rejects.not.toBeInstanceOf(ReviewAlreadyExistsError);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `bun run vitest run src/server/review/create-review.test.ts`
Expected: FAIL com "Cannot find module './create-review'".

- [ ] **Step 3: Implement `createReview`**

Seguir `src/server/account/sign-up.ts`: `import "server-only"`, insert com `id: nanoid()`, `account_id`, `product_id`, `rating`, `comment`, `.select("id, product_id, rating, comment, created_at").single()`. Mapear para camelCase. Constante `UNIQUE_VIOLATION = "23505"`.

- [ ] **Step 4: Run test to verify it passes**

Run: `bun run vitest run src/server/review/create-review.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/server/review/create-review.ts src/server/review/create-review.test.ts
git commit -m "add createReview service"
```

---

### Task 4: Serviço de listagem (`listReviews`) e cálculo da média

**Files:**
- Create: `src/server/review/summary.ts` (função pura)
- Create: `src/server/review/list-reviews.ts`
- Test: `src/server/review/summary.test.ts`
- Test: `src/server/review/list-reviews.test.ts`

**Interfaces:**
- Consumes: `supabaseAdmin`.
- Produces:
  - `computeSummary(ratings: number[]): { count: number; average: number | null }` (em `summary.ts`). Arredonda para uma casa decimal.
  - `listReviews(input: { productId: string; limit?: number; cursor?: string | null }): Promise<{ items: ReviewItem[]; nextCursor: string | null; summary: { count: number; average: number | null } }>` (em `list-reviews.ts`), onde `ReviewItem = { id: string; rating: number; comment: string | null; createdAt: string; firstName: string; lastName: string }`. Usado pela Task 6 e pela página da Task 7.

- [ ] **Step 1: Write the failing tests**

`summary.test.ts`:
```ts
it("retorna average null sem avaliações", () => expect(computeSummary([])).toEqual({ count: 0, average: null }));
it("arredonda para uma casa", () => expect(computeSummary([5, 4, 4]).average).toBe(4.3));
it("uma avaliação de nota 5 vira 5", () => expect(computeSummary([5]).average).toBe(5));
```

`list-reviews.test.ts` (mockar o Supabase para devolver linhas com join em `accounts`):
```ts
it("limit padrão é 20 e limite máximo é 50", async () => {
  await listReviews({ productId: "p1", limit: 500 });
  expect(lastRangeSize).toBe(50 + 1);
});
it("nextCursor é o id do último item quando há mais um registro além do limit", async () => {
  // devolver limit + 1 linhas
  const r = await listReviews({ productId: "p1", limit: 2 });
  expect(r.items).toHaveLength(2);
  expect(r.nextCursor).toBe(r.items[1].id);
});
it("nextCursor é null quando não há mais páginas", async () => {
  const r = await listReviews({ productId: "p1", limit: 20 });
  expect(r.nextCursor).toBeNull();
});
it("usa cursor para continuar sem repetir itens", async () => {
  await listReviews({ productId: "p1", limit: 2, cursor: "rev_2" });
  expect(lastFilter).toMatchObject({ productId: "p1", afterId: "rev_2" });
});
it("summary inclui count total do produto, não só da página", async () => {
  const r = await listReviews({ productId: "p1", limit: 1 });
  expect(r.summary.count).toBe(totalRowsInDb);
});
it("expõe só firstName e lastName do autor", async () => {
  const r = await listReviews({ productId: "p1" });
  expect(Object.keys(r.items[0])).not.toContain("email");
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `bun run vitest run src/server/review/`
Expected: FAIL com "Cannot find module" para `./summary` e `./list-reviews`.

- [ ] **Step 3: Implement**

`computeSummary`: média = soma / count, `Math.round(x * 10) / 10`. `listReviews`: `limit` clampado entre 1 e 50 (padrão 20); consulta `reviews` com `select("id, rating, comment, created_at, accounts(first_name, last_name)")`, filtro `product_id`, ordem `created_at desc, id desc`, cursor por `id` via subconsulta de `created_at`; pedir `limit + 1` linhas para descobrir `nextCursor`. O `summary` vem de uma consulta separada de `count` e de `avg` do produto inteiro (não da página). Se houver erro do banco, lançar `Error`.

- [ ] **Step 4: Run tests to verify they pass**

Run: `bun run vitest run src/server/review/`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/server/review
git commit -m "add listReviews service and summary computation"
```

---

### Task 5: Rota `POST /api/v1/reviews`

**Files:**
- Create: `src/app/api/v1/reviews/route.ts`
- Test: `src/app/api/v1/reviews/route.test.ts`

**Interfaces:**
- Consumes: `createReviewSchema` (Task 2); `createReview`, `ReviewAlreadyExistsError` (Task 3); `getSessionAccountId` (feature `sign-in`).
- Produces: `201 { review }`, `400 { error, issues }`, `401 { error }`, `409 { error }`, `500 { error }`.

- [ ] **Step 1: Write the failing test**

Mockar `@/server/session` (`getSessionAccountId`) e `@/server/review/create-review`. Casos:
```ts
it("401 sem sessão, sem chamar createReview", ...);            // getSessionAccountId -> null
it("400 para rating 6 com issues em 'rating'", ...);
it("400 para corpo JSON malformado", ...);
it("201 e a autora é a da sessão, mesmo que o corpo traga outro accountId", ...);
  // body: { productId, rating, accountId: "outro" } -> createReview chamado com "acc_sessao"
it("409 quando ReviewAlreadyExistsError", ...);
it("500 sem vazar mensagem interna", ...);
```

- [ ] **Step 2: Run test to verify it fails**

Run: `bun run vitest run src/app/api/v1/reviews/route.test.ts`
Expected: FAIL com "Cannot find module './route'".

- [ ] **Step 3: Implement the route**

Mesmo padrão de `src/app/api/v1/sign-up/route.ts`. Ordem: primeiro `getSessionAccountId()` (401), depois o parse do JSON (400), depois o schema (400), depois `createReview(accountId, parsed.data)` (201). O campo `accountId` do corpo é ignorado, pois o schema não o inclui. Responder `201 { review }`.

- [ ] **Step 4: Run test to verify it passes**

Run: `bun run vitest run src/app/api/v1/reviews/route.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/app/api/v1/reviews
git commit -m "add POST /api/v1/reviews route"
```

---

### Task 6: Rota `GET /api/v1/products/[productId]/reviews`

**Files:**
- Create: `src/app/api/v1/products/[productId]/reviews/route.ts`
- Test: `src/app/api/v1/products/[productId]/reviews/route.test.ts`

**Interfaces:**
- Consumes: `listReviews` (Task 4); `createReviewSchema` para validar o `productId` (reutilizar a regra de tamanho e controle, Task 2).
- Produces: `200 { items, nextCursor, summary }` (contrato do spec); `400 { error }` para `productId` inválido ou `limit` não numérico; `500 { error }`.

- [ ] **Step 1: Write the failing test**

```ts
it("200 com items, nextCursor e summary", ...);
it("400 para productId com mais de 255 caracteres", ...);
it("400 para productId com caractere de controle (%07)", ...);
it("limit não numérico ('abc') responde 400", ...);
it("passa cursor e limit para listReviews", ...);
```

- [ ] **Step 2: Run test to verify it fails**

Run: `bun run vitest run "src/app/api/v1/products"`
Expected: FAIL com "Cannot find module './route'".

- [ ] **Step 3: Implement the route**

Ler `params.productId` (Next.js 16: `params` é uma Promise, `await` antes de usar), validar com o mesmo critério de `productId` da Task 2, ler `limit` e `cursor` de `searchParams`, chamar `listReviews`. Responder `200` com o objeto devolvido, sem alterações.

- [ ] **Step 4: Run test to verify it passes**

Run: `bun run vitest run "src/app/api/v1/products"`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add "src/app/api/v1/products"
git commit -m "add GET product reviews route"
```

---

### Task 7: Página `/produtos/[productId]/avaliacoes`

**Files:**
- Create: `src/app/produtos/[productId]/avaliacoes/page.tsx` (Server Component)
- Create: `src/app/produtos/[productId]/avaliacoes/review-form.tsx` (Client Component)
- Create: `src/app/produtos/[productId]/avaliacoes/star-rating.tsx`
- Test: `src/app/produtos/[productId]/avaliacoes/review-form.test.tsx`

**Interfaces:**
- Consumes: `listReviews` (Task 4); `getSessionAccountId` (feature `sign-in`); `createReviewSchema` (Task 2); contrato HTTP de `POST /api/v1/reviews` (Task 5).
- Produces: página pública; `StarRating` (props: `value: number`, `onChange(n: number)`, com botões rotulados "1 estrela" a "5 estrelas", navegáveis por teclado).

- [ ] **Step 1: Write the failing test**

```tsx
it("escapa HTML do comentário (renderiza como texto)", ...);  // Review Focus 1 — renderizar ReviewList com comment '<img src=x onerror=alert(1)>' e checar que não existe elemento img
it("visitante não vê formulário e vê link para /auth/sign-in", ...);  // Review Focus 6 — usar componente ReviewSection com session=null
it("formulário envia nota e comentário e adiciona avaliação à lista após 201", ...);
it("mostra alert vermelho em 409 com a mensagem da API", ...);
```

- [ ] **Step 2: Run test to verify it fails**

Run: `bun run vitest run "src/app/produtos"`
Expected: FAIL com "Cannot find module".

- [ ] **Step 3: Implement**

`page.tsx` busca `listReviews({ productId })` e `getSessionAccountId()` no servidor, mostra média e contagem no topo, lista os itens e passa para `review-form.tsx` só se houver sessão. `review-form.tsx` usa `useForm` + `zodResolver(createReviewSchema)` com `rating` e `comment`, e faz `fetch` para `POST /api/v1/reviews`; em `201` adiciona o item à lista local (estado do componente). Comentário renderizado como `{comment}` em JSX (escape automático do React, sem `dangerouslySetInnerHTML`). `StarRating` é um grupo de `button` com `aria-label` e `aria-pressed`. Verificação: navegador com visitante e com conta logada, sem recarregar a página após enviar.

- [ ] **Step 4: Run test to verify it passes**

Run: `bun run vitest run "src/app/produtos"`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add "src/app/produtos"
git commit -m "add product reviews page and form"
```

---

## Verificação final da feature

- [ ] `bun run vitest run` — todos os testes passam.
- [ ] `bun run lint` e `bun run build` — sem erros.
- [ ] Fluxo manual: conta logada envia avaliação; segunda tentativa mostra alert de 409; visitante vê média e lista sem formulário.
