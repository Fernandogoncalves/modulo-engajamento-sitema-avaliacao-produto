# Sign-In (Login)

## Escopo
Front-End, Back-End, Banco de Dados (leitura da tabela `accounts`)

## Contexto
Pessoas que já criaram conta na plataforma precisam entrar com e-mail e senha. Hoje só existe o fluxo de criação de conta (`/auth/sign-up`). Esta funcionalidade adiciona o login e a sessão que as próximas funcionalidades autenticadas vão usar.

## Requisitos funcionais
1. Página de login em `/auth/sign-in` com os campos:
    1. `email`: obrigatório, formato de e-mail válido
    2. `password`: obrigatório
2. Validação no formulário na camada de cliente (React-Hook-Form + zod). A requisição só é enviada se o formulário estiver válido.
3. A requisição deve ser um `POST` para `/api/v1/sign-in` com o corpo em JSON: `{ "email": string, "password": string }`.
4. No servidor:
    1. Normalizar o e-mail (trim + minúsculas) antes de buscar.
    2. Buscar a conta na tabela `accounts` pelo `email`.
    3. Recusar a conta se `active` for `false`.
    4. Comparar a senha com o hash armazenado usando `bcryptjs` (`bcrypt.compare`).
5. Em caso de sucesso, criar uma sessão:
    1. Gerar um token JWT assinado com `jose` (HS256), com `sub` = `accounts.id` e expiração de 7 dias.
    2. Gravar o token em um cookie `session` com `HttpOnly`, `Secure`, `SameSite=Lax` e `Path=/`.
    3. Responder `200` com `{ "id": string, "email": string, "firstName": string, "lastName": string }`. Nunca devolver `password` ou `salt`.
6. Respostas da API:
    1. `200`: login realizado, sessão criada.
    2. `400`: corpo mal formatado ou campos inválidos (com a lista `issues`, no mesmo formato de `/api/v1/sign-up`).
    3. `401`: e-mail não encontrado, senha incorreta ou conta inativa. A mensagem é sempre a mesma: `"E-mail ou senha inválidos"`.
    4. `500`: erro interno.
7. Mostrar o erro `401` e o erro `500` em um alert vermelho no formulário.
8. Em caso de sucesso, navegar para `/`.
9. A página de login deve ter um link para `/auth/sign-up` e o link de cadastro deve apontar para `/auth/sign-in`, para navegação entre os dois fluxos.

## Requisitos não funcionais
- Segurança:
    - Senhas nunca são gravadas, logadas ou devolvidas em texto puro.
    - A mensagem de erro não revela se o e-mail existe (evita enumeração de contas).
    - O cookie de sessão não é acessível por JavaScript (`HttpOnly`).
    - A chave de assinatura vem da variável de ambiente `SESSION_SECRET`. Se ela estiver ausente, o servidor não deve iniciar a sessão e deve falhar com erro claro.
    - A requisição deve trafegar por HTTPS.
- UI/UX: formulário bonito, moderno e consistente com a página de cadastro. Estados de carregamento e desabilitação do botão durante o envio.
- Performance: a resposta do login deve ficar em até 1 segundo no p95 (a comparação bcrypt com custo 12 leva cerca de 190 ms nesta máquina).

## Você deve
- Criar a rota `POST /api/v1/sign-in` seguindo o padrão de `src/app/api/v1/sign-up/route.ts`.
- Criar a página `/auth/sign-in` seguindo o padrão de `src/app/auth/sign-up/`.
- Criar a camada de sessão em `src/server/session.ts` com duas funções: `createSession(accountId)` (que grava o cookie) e `getSessionAccountId()` (que lê o cookie, valida o JWT e devolve o `accountId` ou `null`). Essa função será usada pelas próximas funcionalidades autenticadas.
- Adicionar `SESSION_SECRET` em `src/server/env.ts` e no `.env.example`, se o arquivo existir.

## Você não deve
- Implementar cadastro, recuperação de senha, troca de senha ou envio de e-mail.
- Implementar login social (Google, GitHub etc.).
- Implementar tela de perfil ou área logada além de redirecionar para `/`.
- Implementar limite de tentativas de login (rate limit). Fica como pendência para outra entrega.
- Usar o módulo `crypto` nativo do Node para hash ou comparação de senha. Usar `bcryptjs`.

## Tecnologias (Stack)
React.js, Next.js, React-Hook-Form, zod, Shadcn, TailwindCSS, Supabase, bcryptjs (comparação de senha), jose (JWT da sessão).

## Critérios de aceitação
- Existe a página `/auth/sign-in` com formulário de e-mail e senha.
- O formulário valida os campos antes de enviar.
- Com credenciais corretas, a API responde `200`, grava o cookie `session` (HttpOnly, Secure, SameSite=Lax) e o usuário é levado para `/`.
- Com e-mail inexistente, senha errada ou conta inativa, a API responde `401` com a mensagem `"E-mail ou senha inválidos"` e o formulário mostra o alert vermelho.
- A resposta de sucesso não contém `password` nem `salt`.
- `getSessionAccountId()` devolve o `id` da conta com cookie válido, e `null` com cookie ausente, adulterado ou expirado.
- Sem `SESSION_SECRET` configurado, o login não cria sessão.

## Resultado
- Pessoas conseguem entrar na plataforma e ficam com uma sessão válida para acessar funcionalidades autenticadas.
