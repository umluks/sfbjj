# ADR 0003 — Plano de Migração para Autenticação Segura e RLS Restritivo

- **Status:** Proposto (Aguardando execução coordenada com banco remoto)
- **Data:** 2026-12-21
- **Contexto:** Atualmente, `src/application/services/authService.ts` realiza login consultando as tabelas `administradores`, `professores` e `alunos` com a `VITE_SUPABASE_ANON_KEY` e comparando senhas em texto plano (incluindo fallback `#sfbjj2026` para alunos). Consequentemente, as migrações `10_curriculo_e_rls.sql` e `17_validacao_tecnicas_e_notificacoes.sql` mantêm políticas `FOR ALL USING (true)`.

## Risco Atual

Qualquer cliente externo com acesso à URL e à `anon key` públicas do bundle Vite pode consultar ou modificar tabelas sem autenticação efetiva no PostgreSQL.

## Estratégia Alvo (Em Etapas)

1. **Provisionamento de Identidade:**
   - Adotar Supabase Auth (`auth.users`) para todos os perfis (`admin`, `teacher`, `student`) com vínculo por `user_id uuid REFERENCES auth.users(id)`.
   - Para manter a UX de **login por CPF para alunos** (inclusive alunos/dependentes que compartilham e-mail conforme `13_remover_unicidade_email_alunos.sql`), implementar uma Edge Function de autenticação/lookup ou mapeamento controlado para e-mail sintético interno (`cpf@auth.sfbjj.internal`) sem expor a tabela `alunos` anonimamente.
2. **Ativação de RLS por Perfil:**
   - Substituir políticas `USING (true)` por políticas baseadas em `auth.uid()` e claims/funções `SECURITY DEFINER` (verificando `role` em tabela de perfis controlada).
   - Manter acesso `SELECT` público apenas para dados não sensíveis necessários na Landing Page (`avisos`, `aulas`, `turmas`).
3. **Migração Segura de Senhas:**
   - Eliminar comparação em texto plano e senha padrão fixa; forçar troca/ativação no primeiro acesso após migração.

## Pré-requisitos antes da Execução

- Cobertura mínima de testes automatizados nos serviços de autenticação e repositórios (Fase 2B — já iniciada em `tests/unit/authService.test.ts`).
- Contrato `IAuthRepository` definido em `src/domain/repositories/authRepository.ts` e migração preparatória não-destrutiva `supabase/migrations/18_preparacao_auth_uid.sql` (adiciona `auth_user_id` opcional e indexado).
- Backup completo do banco Supabase de produção e janela de manutenção comunicada à academia antes de ativar políticas RLS restritivas.
