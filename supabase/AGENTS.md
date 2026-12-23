# AGENTS.md — Regras de Banco e Edge Functions (`supabase/`)

## Migrações SQL (`supabase/migrations/`)

- **Nunca edite migrações já aplicadas/versionadas** (`00_` a `18_`); crie sempre uma nova migração incremental.
- **Numeração:** utilize prefixo numérico sequencial de dois dígitos a partir de `19_` (`19_descricao_curta.sql`). Nota histórica: existem dois arquivos `06_` (`06_atualizar_status_pendente.sql` e `06_foto_e_cbjj_professor.sql`) que devem ser preservados como estão para não quebrar ambientes existentes.
- Use DDL idempotente quando apropriado (`IF NOT EXISTS`, `DROP POLICY IF EXISTS`) e adicione índices para chaves estrangeiras e colunas de filtro frequente.

## Segurança, RLS e Dados de Seed

- **Atenção ao estado atual de RLS:** migrações atuais (ex.: `10_curriculo_e_rls.sql` e `17_validacao_tecnicas_e_notificacoes.sql`) utilizam políticas permissivas (`FOR ALL USING (true)`) por conta da autenticação customizada sem Supabase Auth nativo. Ao criar novas tabelas, documente explicitamente a política aplicada e planeje a transição para políticas baseadas em `auth.uid()` / JWT.
- **Privacidade:** nunca adicione dados pessoais reais (CPFs, telefones, e-mails de alunos) em `seed.sql` ou arquivos CSV versionados; utilize apenas dados fictícios/anonimizados.

## Edge Functions (`supabase/functions/`)

- As funções em `supabase/functions/` executam em **Deno** (configurado em `.vscode/settings.json` via `deno.enablePaths`).
- Segredos (como `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`) devem ser lidos via `Deno.env.get(...)` e configurados nos secrets do Supabase, nunca hardcoded.
