# Cadastro de Usuários e Feedback (BD_SoftCRUD)

Versão simplificada do projeto da faculdade de Banco de Dados com Node.js, Express e PostgreSQL.

## Requisitos

- Node.js 20 ou superior
- PostgreSQL rodando (via pgAdmin ou `psql`)

## 1. Criar a base de dados previamente

Antes de iniciar o servidor, crie o banco de dados no PostgreSQL (no pgAdmin ou no `psql`) com o mesmo nome definido em `.env` (`feedback360`):

```sql
CREATE DATABASE feedback360;
```

> As tabelas (`usuarios` e `feedback`) definidas em `sql/schema.sql` **não precisam** ser criadas manualmente — elas são criadas automaticamente ao iniciar o servidor.

## 2. Conferir o `.env`

Verifique se os dados de acesso ao seu PostgreSQL estão corretos no arquivo `.env`:

```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=feedback360
DB_USER=postgres
DB_PASSWORD=postgres

PORT=3000
```

## 3. Instalar dependências e iniciar

Na pasta do projeto, execute:

```bash
npm install
npm start
```

Depois, acesse `http://localhost:3000`.

### Comandos disponíveis

| Comando | O que faz |
|---|---|
| `npm start` | Inicia o servidor (`node src/app.js`) e cria as tabelas, se ainda não existirem |
| `npm run dev` | Inicia com recarregamento automático (`node --watch src/app.js`) ao salvar arquivos |

## Estrutura do projeto

```text
sql/schema.sql         tabelas usuarios e feedback
src/app.js             servidor Express, queries SQL e rotas /api/usuarios e /api/feedbacks
src/db/pool.js         conexão com o PostgreSQL
src/db/tabelas.js      executa sql/schema.sql ao iniciar
frontend/index.html    tela do CRUD de usuários e feedbacks
frontend/js/index.js   chamadas fetch para /api/usuarios e /api/feedbacks
```
