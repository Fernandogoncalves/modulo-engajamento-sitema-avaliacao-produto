# Sign-Up (Criação de Conta)

## Escopo
Front-End, Back-End, Banco de Dados

## Contexto
Precisamos imprentar o fluxo para criação de contas na plataforma, as pessoas precisaram fornecer:
- Primeiro Nome
- Sobrenome
- Email
- Senha
- Confirmação de senha

## Requisitos funcionais
1. Precisamos adicionar validação no formulário na camada de cliente
    1.  Caso o formulário esteja válido podemos enviar a requisição para a API
2. Os campos de nome e sobrenome devem ser separados
3. Precisamos criar uma nova conta no banco de dados na tabela de `accounts`
    1.  `id`: nanoid (gerado com `nanoid` na camada de API)
    2.  `first_name`: text
    3.  `last_name`: text
    4.  `created_at`: timestamp
    5.  `updated_at`: timestamp
    6.  `active`: boolean
    7.  `email`: text
    8.  `password`: text (hash bcrypt gerado com `bcryptjs`)
    9.  `salt`: text (salt gerado com `bcryptjs`, armazenado em texto puro)
4. A requisição dever er um `POST` para /api/V1/sing-up e receber os dados como JSON no `body`
5.  Caso tudo dê certo retonar `201` ou erros de acordo com validação:
    1. `400` : Má formatação de dados

##  Requisitos não funcionais
- Segurança: Precisamos salvar as senhas de forma segura no banco de dados
    -   Precisamos recber os dados do cliente de forma segura usando HTTPS (para previnir network sniff)
-   UI/UX: Boa experiência de uso através de uma interface bonita, elegante, moderna
-   Performance: O processo de criação de conta precisa ser rápido

## Você deve
-   Criar a base do projeto com endpoint inicial para criação de conta
-   Cria base de projeto com uma página inicial para a interface de criação de conta
-   Configurar as bibliotecas base
-   

## Você não deve
-   Implementar qualquer outra funcionalidade que não esteja relacionada com sign-up (Criação de contas)
-   Não vamos realizar nenhum envio de email no momento, apenas processar a requisição, salvar no banco de dados e tornar um sucesso.
## Tecnologias (Stack)
React.js, Next.js, React-Hook-Form, Shadcn, Tailwild, Supabase, TRCP, Bunjs, bcryptjs (salt e hash de senha; não usar o módulo `crypto` nativo do Node).

## Critérios de aceitação
-   Temos uma página para criar a nova conta em `/auth/sing-up`
-   A página contém um formulário com validação
-   A plataforma consegue se comunicar com a API para enviar os dados e receber uma resposta
-   Estamos informando possíveis erros:
     -   Mostrar um alert em vermelho no formulário
-   Estamos informando o sucesso de criação da conta:
    -   Navegar para `/auth/sing-up/success`

## Resultado
-   Pessoas conseguem criar uma nova conta na plataforma.


