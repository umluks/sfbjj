-- 18_preparacao_auth_uid.sql
-- Preparação não-destrutiva para migração futura ao Supabase Auth (ADR 0003).
-- Adiciona a coluna opcional auth_user_id vinculada a auth.users sem quebrar
-- o fluxo de login atual nem alterar as políticas RLS vigentes.

ALTER TABLE public.alunos
  ADD COLUMN IF NOT EXISTS auth_user_id uuid UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL;

ALTER TABLE public.professores
  ADD COLUMN IF NOT EXISTS auth_user_id uuid UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL;

ALTER TABLE public.administradores
  ADD COLUMN IF NOT EXISTS auth_user_id uuid UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_alunos_auth_user_id ON public.alunos(auth_user_id);
CREATE INDEX IF NOT EXISTS idx_professores_auth_user_id ON public.professores(auth_user_id);
CREATE INDEX IF NOT EXISTS idx_administradores_auth_user_id ON public.administradores(auth_user_id);
