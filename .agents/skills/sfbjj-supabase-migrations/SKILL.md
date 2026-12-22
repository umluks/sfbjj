---
name: sfbjj-supabase-migrations
description: Convenções e checklist para criar e revisar migrações SQL e Edge Functions no projeto SFBJJ. Use sempre que adicionar tabelas, colunas, índices, políticas RLS ou atualizar `supabase/migrations/` e `supabase/functions/`.
---

# Migrações SQL e Backend Supabase — SFBJJ

## Convenções de Numeração e Arquivos

1. **Nunca altere** migrações já versionadas (`00_` a `17_`).
2. Crie sempre uma nova migração com prefixo numérico sequencial de dois dígitos a partir de `18_` (ex.: `18_nome_descritivo.sql`).
3. Nota histórica: existem duas migrações com prefixo `06_` (`06_atualizar_status_pendente.sql` e `06_foto_e_cbjj_professor.sql`). Preserve ambas inalteradas.

## Checklist Obrigatório de DDL

- Utilize `IF NOT EXISTS` / `IF EXISTS` para manter scripts idempotentes quando aplicável.
- Crie índices explícitos (`CREATE INDEX IF NOT EXISTS`) para chaves estrangeiras e colunas usadas em filtros frequentes (ex.: `status`, `aluno_id`, `data`).
- Defina restrições `CHECK` e `REFERENCES ... ON DELETE ...` consistentes com os modelos em `src/domain/models/`.

## Segurança e RLS

- Habilite RLS em toda nova tabela (`ALTER TABLE public.<tabela> ENABLE ROW LEVEL SECURITY;`).
- Documente em comentário SQL o motivo caso uma política permissiva provisória seja usada enquanto a autenticação customizada (`authService.ts`) ainda estiver ativa; sempre inclua comentário orientando a política restritiva alvo para quando o Supabase Auth for adotado.
- **Nunca** insira CPFs, telefones ou e-mails reais em `supabase/seed.sql` ou arquivos `.csv`.

## Edge Functions (`supabase/functions/`)

- Runtime **Deno** (ex.: `supabase/functions/send-email/index.ts`).
- Leia segredos exclusivamente com `Deno.env.get(...)` sem prefixo `VITE_` como padrão primário.
- Atualize `docs/architecture/overview.md` ou `README.md` quando adicionar novas tabelas ou funções relevantes.
