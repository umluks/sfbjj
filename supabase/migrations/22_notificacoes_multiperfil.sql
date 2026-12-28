-- 22_notificacoes_multiperfil.sql
-- Evolução da tabela de notificações para suporte multiperfil (Aluno, Professor e Administrador)

ALTER TABLE public.notificacoes
  ALTER COLUMN aluno_id DROP NOT NULL;

ALTER TABLE public.notificacoes
  ADD COLUMN IF NOT EXISTS destinatario_role text NOT NULL DEFAULT 'student',
  ADD COLUMN IF NOT EXISTS professor_id bigint REFERENCES public.professores(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS admin_id bigint REFERENCES public.administradores(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS remetente_nome text,
  ADD COLUMN IF NOT EXISTS remetente_role text;

CREATE INDEX IF NOT EXISTS idx_notificacoes_destinatario_role
  ON public.notificacoes(destinatario_role);

CREATE INDEX IF NOT EXISTS idx_notificacoes_professor_id
  ON public.notificacoes(professor_id);

CREATE INDEX IF NOT EXISTS idx_notificacoes_admin_id
  ON public.notificacoes(admin_id);
