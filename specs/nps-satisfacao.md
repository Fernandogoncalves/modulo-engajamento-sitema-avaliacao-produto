# Pesquisa de Satisfação (NPS)

## Escopo
Front-End, Back-End, Banco de Dados

## Contexto
Queremos medir o engajamento das pessoas com a plataforma por meio de uma pergunta simples: "Em uma escala de 0 a 10, qual a chance de você recomendar esta plataforma a um colega?". A pesquisa é anônima e não depende de login, para que possa ser respondida por qualquer visitante.

## Requisitos funcionais
1. Criar a tabela `nps_responses` com:
    1. `id`: text, gerado com `nanoid` na camada de API
    2. `score`: smallint, obrigatório, entre 0 e 10
    3. `comment`: text, opcional, máximo de 500 caracteres
    4. `created_at`: timestamp
2. Página `/nps` com:
    1. A pergunta da pesquisa.
    2. Uma escala de 0 a 10 com os 11 botões visíveis.
    3. Um campo de comentário opcional.
    4. Um botão de envio, habilitado somente depois que uma nota for escolhida.
3. A requisição é um `POST` para `/api/v1/nps` com o corpo em JSON: `{ "score": number, "comment"?: string }`.
4. Respostas da API:
    1. `201`: resposta registrada, com `{ "id": string }`.
    2. `400`: nota fora de 0 a 10, nota que não é inteiro, comentário com mais de 500 caracteres ou corpo mal formatado (com a lista `issues`).
    3. `500`: erro interno.
5. Em caso de sucesso, navegar para `/nps/obrigado`, que agradece a participação.
6. Mostrar os erros `400` e `500` em um alert vermelho no formulário.
7. Validar no cliente com zod e React-Hook-Form antes de enviar, com as mesmas regras do servidor.

## Requisitos não funcionais
- Anonimato: a tabela não guarda nome, e-mail, IP, cookie ou identificador de usuário.
- Segurança: o comentário é tratado como texto puro (sem HTML). Limite de tamanho no corpo da requisição para evitar payloads grandes.
- UI/UX: escala clara e fácil de usar em celular e desktop (os botões de nota devem ter área de toque de pelo menos 40 px), navegável por teclado, com rótulo acessível em cada botão.
- Performance: o envio deve responder em até 300 ms no p95.

## Você deve
- Criar a migration `supabase/migrations/<timestamp>_create_nps_responses_table.sql` com a tabela e a restrição de `score` entre 0 e 10.
- Criar a rota `POST /api/v1/nps` seguindo o padrão de `src/app/api/v1/sign-up/route.ts`.
- Criar as validações em `src/lib/validations/nps.ts` (zod), usadas no cliente e no servidor.
- Criar a página `/nps` e a página `/nps/obrigado`.

## Você não deve
- Vincular a resposta a uma conta ou sessão.
- Guardar IP, cookie, user agent ou qualquer identificador do visitante.
- Implementar painel de resultados, cálculo de NPS ou exportação de respostas. Fica para outra entrega.
- Impedir respostas repetidas do mesmo visitante (não há identificação para isso nesta entrega).
- Implementar envio de e-mail.

## Tecnologias (Stack)
React.js, Next.js, React-Hook-Form, zod, Shadcn, TailwindCSS, Supabase, nanoid.

## Critérios de aceitação
- A página `/nps` mostra a pergunta, a escala de 0 a 10 e o campo de comentário opcional.
- O botão de envio fica desabilitado enquanto nenhuma nota for escolhida.
- `POST /api/v1/nps` com nota de 0 a 10 responde `201` e grava a linha em `nps_responses` sem nenhum campo de identificação.
- Nota 11, nota -1, nota 7.5 ou comentário com mais de 500 caracteres responde `400`.
- Após o envio com sucesso, o usuário vai para `/nps/obrigado`.
- Erros do servidor aparecem em alert vermelho no formulário.

## Resultado
- A plataforma passa a coletar respostas anônimas de NPS, prontas para análise em uma entrega futura.
