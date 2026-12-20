# Feedback de Produto

## Escopo
Front-End, Back-End, Banco de Dados

## Contexto
Pessoas com conta na plataforma dão um feedback sobre um produto: uma nota de 1 a 5 estrelas e um comentário obrigatório. O feedback fica vinculado ao produto e à conta que o escreveu.

Substitui a pesquisa de NPS anônima, que foi removida. A tabela `products_feedbacks` referencia `products` e `accounts`.

**Dependências:** a tabela `products` (migration `20261219120000_create_products_table.sql`) e a funcionalidade `sign-in`, que fornece `getSessionAccountId()`.

## Requisitos funcionais
1. A tabela `products_feedbacks` tem:
    1. `id`: text, gerado com `nanoid` na camada de API
    2. `score`: int, obrigatório, entre 1 e 5
    3. `comment`: text, obrigatório
    4. `product_id`: text, obrigatório, referência a `products(id)` com `on delete cascade`
    5. `created_by`: text, obrigatório, referência a `accounts(id)` com `on delete cascade`
    6. `created_at`: timestamp, padrão `now()`
2. `POST /api/v1/feedbacks` cria um feedback com o corpo em JSON: `{ "productId": string, "score": number, "comment": string }`.
    1. O autor (`created_by`) vem sempre da sessão, nunca do corpo da requisição.
    2. Respostas: `201` com `{ "feedback": { id, productId, score, comment, createdAt } }`; `400` para dados inválidos (com `issues`); `401` sem sessão válida; `404` se o produto não existe; `500` para erro interno.
3. Página `/produtos/[productId]/feedback` mostra:
    1. Para contas logadas, um formulário com seletor de 1 a 5 estrelas e campo de comentário.
    2. Para visitantes, um link para `/auth/sign-in` no lugar do formulário.
4. Validação do formulário no cliente com as mesmas regras do servidor.
5. Após o envio com sucesso, mostrar a confirmação no formulário, sem recarregar a página.

## Requisitos não funcionais
- Segurança: o autor vem da sessão no servidor. O comentário é tratado como texto puro (sem HTML).
- UI/UX: seletor de estrelas navegável por teclado, com rótulo para leitores de tela.
- Performance: o envio deve responder em até 500 ms no p95.

## Você deve
- Criar a rota `POST /api/v1/feedbacks`.
- Criar a validação em `src/lib/validations/product-feedback.ts` (zod).
- Criar a lógica de gravação em `src/server/product-feedback/`.
- Criar a página `/produtos/[productId]/feedback` e o formulário.

## Você não deve
- Permitir mais de um feedback por conta e produto. Não há restrição de unicidade nesta entrega.
- Implementar edição, exclusão, moderação ou listagem de feedbacks.
- Implementar média de notas. Fica para outra entrega.

## Tecnologias (Stack)
React.js, Next.js, React-Hook-Form, zod, Shadcn, TailwindCSS, Supabase, nanoid, `getSessionAccountId()` da funcionalidade `sign-in`.

## Critérios de aceitação
- Conta logada envia feedback com nota de 1 a 5 e comentário, e recebe `201` com o feedback criado.
- Sem sessão, `POST /api/v1/feedbacks` responde `401`.
- Nota fora de 1 a 5, comentário vazio ou com mais de 500 caracteres responde `400`.
- Produto inexistente responde `404` com a mensagem `"Produto não encontrado"`.
- O autor gravado é sempre o da sessão.
- A página mostra o formulário para contas logadas e o link de login para visitantes.

## Resultado
- Pessoas conseguem avaliar produtos com nota e comentário, vinculados à própria conta.
