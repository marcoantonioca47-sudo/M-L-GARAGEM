# MR GARAGEM

Sistema para controlar motos em montagem, peças, despesas, vendas e lucro.

## Desenvolvimento

1. Instale Node.js 20 ou superior.
2. Execute `npm install`.
3. Execute `npm run dev`.

## Banco de dados e publicação

O banco PostgreSQL Neon já possui as tabelas `motos`, `lancamentos` e `vendas`. Para publicar na Vercel, importe este repositório e configure a variável de ambiente `DATABASE_URL` com a connection string do banco Neon. Não coloque essa credencial no código, no frontend ou no GitHub.

As rotas em `/api` usam essa variável exclusivamente no servidor. O frontend pode ser executado localmente, mas os cadastros só serão persistidos quando as funções de API estiverem hospedadas com a variável configurada.
