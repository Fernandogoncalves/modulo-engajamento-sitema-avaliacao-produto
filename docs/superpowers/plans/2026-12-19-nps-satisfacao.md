# Pesquisa de Satisfação (NPS) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Coletar respostas anônimas de NPS (nota 0 a 10 + comentário opcional) por página pública e API, sem nenhum dado de identificação.

**Architecture:** Tabela `nps_responses` sem colunas de identificação. Validação zod compartilhada entre cliente e servidor. A rota `POST /api/v1/nps` valida, limita o tamanho do corpo e grava a resposta com `nanoid`. A página `/nps` é um formulário de cliente com escala de 11 botões, que navega para `/nps/obrigado` em caso de sucesso.

**Tech Stack:** Next.js (App Router), React 19, React-Hook-Form + zod, Shadcn, Supabase (PostgreSQL), nanoid, Vitest + @testing-library/react (pré-requisito).

**Spec:** [specs/nps-satisfacao.md](../../../specs/nps-satisfacao.md)

**Pré-requisito de execução:** runner de testes configurado (ver o plano `sign-in`). Esta feature não depende de outras.

## Global Constraints

- Tabela `nps_responses`: sem nome, e-mail, IP, cookie, user agent ou identificador de conta.
- `score` inteiro entre 0 e 10; `comment` até 500 caracteres.
- Rota: `POST /api/v1/nps`, corpo JSON, respostas `201`, `400`, `500`.
- Corpo da requisição limitado a 4 KB (acima disso, `413`).
- Envio em até 300 ms no p95.
- Botões de nota com área de toque de pelo menos 40 px, navegáveis por teclado, com rótulo acessível.
- Não implementar: painel de resultados, cálculo de NPS, exportação, vínculo com conta, envio de e-mail.

## Review Focus

1. Comentário só com espaços é tratado como vazio e gravado como `null`. Coberto na Task 2.
2. Comentário de 500 caracteres com emoji ou acento é contado por caractere, não por byte, e é aceito quando tem 500 caracteres. Coberto na Task 2.
3. Nota enviada como texto (`"7"`) ou decimal (`7.5`) responde `400`. Coberto na Task 2 e na Task 4.
4. Corpo JSON malformado responde `400`, e corpo acima de 4 KB responde `413`, nunca `500`. Coberto na Task 4.
5. Duplo clique no botão de envio não cria duas linhas: o botão fica desabilitado durante o envio. Coberto na Task 5.
6. Falha de rede ou `500` reabilita o botão e mostra o alert, sem perder o comentário digitado. Coberto na Task 5.

---

### Task 1: Migration da tabela `nps_responses`

**Files:**
- Create: `supabase/migrations/<timestamp>_create_nps_responses_table.sql`

**Interfaces:**
- Consumes: nada.
- Produces: tabela `public.nps_responses` com `id`, `score`, `comment`, `created_at`, usada pela Task 3.

- [ ] **Step 1: Write the migration**

```sql
create table public.nps_responses (
  id text primary key,
  score smallint not null check (score between 0 and 10),
  comment text check (comment is null or char_length(comment) <= 500),
  created_at timestamptz not null default now()
);

alter table public.nps_responses enable row level security;
```

- [ ] **Step 2: Apply and verify constraints**

Aplicar a migration. Verificação: `insert ... score = 11` deve falhar na checagem; `score = 10` deve passar. Esperado: o primeiro erro e uma linha gravada.

- [ ] **Step 3: Commit**

```bash
git add supabase/migrations
git commit -m "add nps_responses table migration"
```

---

### Task 2: Validação da resposta NPS

**Files:**
- Create: `src/lib/validations/nps.ts`
- Test: `src/lib/validations/nps.test.ts`

**Interfaces:**
- Consumes: nada.
- Produces: `npsSchema` (zod) e `type NpsInput = { score: number; comment: string | null }`, usados pelas Tasks 3, 4 e 5. Na saída, `comment` vazio ou só espaços vira `null`.

- [ ] **Step 1: Write the failing test**

```ts
import { describe, expect, it } from "vitest";
import { npsSchema } from "./nps";

describe("npsSchema", () => {
  it.each([0, 10])("aceita nota %s", (score) => expect(npsSchema.parse({ score }).score).toBe(score));
  it.each([11, -1, 7.5])("rejeita nota %s", (score) => expect(() => npsSchema.parse({ score })).toThrow());
  it("rejeita nota enviada como string", () => expect(() => npsSchema.parse({ score: "7" })).toThrow());
  it("comentário só com espaços vira null", () => expect(npsSchema.parse({ score: 3, comment: "   " }).comment).toBeNull());
  it("aceita 500 caracteres com emoji, contando por caractere", () => {
    const text = "😀".repeat(500);
    expect(npsSchema.parse({ score: 3, comment: text }).comment).toBe(text);
  });
  it("rejeita 501 caracteres", () => expect(() => npsSchema.parse({ score: 3, comment: "a".repeat(501) })).toThrow());
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `bun run vitest run src/lib/validations/nps.test.ts`
Expected: FAIL com "Cannot find module './nps'".

- [ ] **Step 3: Implement `npsSchema`**

`score`: `z.number({ error: "Escolha uma nota de 0 a 10" }).int().min(0).max(10)`. `comment`: `z.string().trim().max(500).optional().transform(v => (v ? v : null))`. Atenção: `z.string().max` conta unidades UTF-16; para contar por ponto de código, usar `refine((v) => [...v].length <= 500)` no lugar de `.max(500)`.

- [ ] **Step 4: Run test to verify it passes**

Run: `bun run vitest run src/lib/validations/nps.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/validations/nps.ts src/lib/validations/nps.test.ts
git commit -m "add NPS validation schema"
```

---

### Task 3: Serviço de gravação (`saveNpsResponse`)

**Files:**
- Create: `src/server/nps/save-nps-response.ts`
- Test: `src/server/nps/save-nps-response.test.ts`

**Interfaces:**
- Consumes: `NpsInput` (Task 2); `supabaseAdmin`; `nanoid`.
- Produces: `saveNpsResponse(input: NpsInput): Promise<{ id: string }>`, usado pela Task 4.

- [ ] **Step 1: Write the failing test**

Mockar `@/server/supabase` capturando o payload do `insert`.

```ts
it("grava somente id, score e comment", async () => {
  await saveNpsResponse({ score: 9, comment: "ótimo" });
  expect(Object.keys(insertedPayload).sort()).toEqual(["comment", "id", "score"]);
});
it("id é gerado pelo nanoid (21 caracteres)", async () => {
  const r = await saveNpsResponse({ score: 0, comment: null });
  expect(r.id).toMatch(/^[\w-]{21}$/);
});
it("lança Error quando o banco falha", async () => {
  mockError = { message: "boom" };
  await expect(saveNpsResponse({ score: 1, comment: null })).rejects.toThrow();
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `bun run vitest run src/server/nps/save-nps-response.test.ts`
Expected: FAIL com "Cannot find module".

- [ ] **Step 3: Implement**

`import "server-only"`. Inserir `{ id: nanoid(), score, comment }` em `nps_responses` com `.select("id").single()`. Lançar `Error("Falha ao salvar a resposta NPS: ...")` em erro. Não passar nenhum outro campo.

- [ ] **Step 4: Run test to verify it passes**

Run: `bun run vitest run src/server/nps/save-nps-response.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/server/nps
git commit -m "add saveNpsResponse service"
```

---

### Task 4: Rota `POST /api/v1/nps`

**Files:**
- Create: `src/app/api/v1/nps/route.ts`
- Test: `src/app/api/v1/nps/route.test.ts`

**Interfaces:**
- Consumes: `npsSchema` (Task 2); `saveNpsResponse` (Task 3).
- Produces: `201 { id }`, `400 { error, issues? }`, `413 { error }`, `500 { error }`.

- [ ] **Step 1: Write the failing test**

Mockar `@/server/nps/save-nps-response`. Casos:
```ts
it("201 com { id } para nota válida, e saveNpsResponse recebe só score e comment", ...);
it("400 para nota 11 com issues em 'score'", ...);
it("400 para corpo JSON malformado", ...);
it("413 quando Content-Length passa de 4096 bytes, sem chamar saveNpsResponse", ...);
it("500 sem vazar mensagem interna", ...);
```

- [ ] **Step 2: Run test to verify it fails**

Run: `bun run vitest run src/app/api/v1/nps/route.test.ts`
Expected: FAIL com "Cannot find module './route'".

- [ ] **Step 3: Implement the route**

Mesmo padrão de `src/app/api/v1/sign-up/route.ts`. Antes do parse, checar `Content-Length`: se maior que 4096, responder `413`. Depois o parse JSON (400), o `npsSchema.safeParse` (400 com `issues`), `saveNpsResponse(parsed.data)` (201 com `{ id }`) e erro genérico (500).

- [ ] **Step 4: Run test to verify it passes**

Run: `bun run vitest run src/app/api/v1/nps/route.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/app/api/v1/nps
git commit -m "add POST /api/v1/nps route"
```

---

### Task 5: Página `/nps` e `/nps/obrigado`

**Files:**
- Create: `src/app/nps/page.tsx`
- Create: `src/app/nps/nps-form.tsx` (Client Component)
- Create: `src/app/nps/obrigado/page.tsx`
- Test: `src/app/nps/nps-form.test.tsx`

**Interfaces:**
- Consumes: `npsSchema`, `NpsInput` (Task 2); contrato HTTP de `POST /api/v1/nps` (Task 4); `Button`, `Alert`, `Textarea` ou `Input` de `src/components/ui/`.
- Produces: página `/nps`; página `/nps/obrigado`; navegação com `router.push("/nps/obrigado")` em `201`.

- [ ] **Step 1: Write the failing test**

```tsx
it("botão de envio começa desabilitado e habilita após escolher uma nota", ...);
it("mostra 11 botões de nota com rótulos de 0 a 10", ...);
it("ignora cliques repetidos durante o envio (uma única chamada de fetch)", ...);  // Review Focus 5
it("mostra alert vermelho em 500 e reabilita o botão, mantendo o comentário", ...); // Review Focus 6
it("navega para /nps/obrigado em 201", ...);
```

- [ ] **Step 2: Run test to verify it fails**

Run: `bun run vitest run src/app/nps`
Expected: FAIL com "Cannot find module".

- [ ] **Step 3: Implement**

`nps-form.tsx`: `useForm` com `zodResolver(npsSchema)`, `score` como `number | undefined`. Botões de 0 a 10 em grade, cada um com `aria-label="Nota N de 10"` e `aria-pressed`, área de toque de 40 px. Botão de envio com `disabled={score === undefined || isSubmitting}`. `fetch("/api/v1/nps", { method: "POST" })`; em `201`, `router.push("/nps/obrigado")`; em erro, `Alert` vermelho e o botão volta a ficar habilitado. `page.tsx` renderiza a pergunta e o `NpsForm`. `obrigado/page.tsx` é um agradecimento estático. Verificação: navegador em celular e desktop, e teste de teclado (Tab e Enter nos botões de nota).

- [ ] **Step 4: Run test to verify it passes**

Run: `bun run vitest run src/app/nps`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/app/nps
git commit -m "add NPS page, form and thank-you page"
```

---

## Verificação final da feature

- [ ] `bun run vitest run` — todos os testes passam.
- [ ] `bun run lint` e `bun run build` — sem erros.
- [ ] Fluxo manual: enviar nota 9 com comentário em `/nps` → `/nps/obrigado`; conferir no Supabase que a linha tem só `id`, `score`, `comment` e `created_at`.
