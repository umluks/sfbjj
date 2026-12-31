-- 24_rls_administradores_delete_insert.sql
-- Adiciona políticas RLS de INSERT e DELETE na tabela public.administradores
-- (04_separacao_tabelas.sql habilitou RLS apenas com SELECT e UPDATE)

DROP POLICY IF EXISTS "Permitir insercao de administradores" ON public.administradores;
CREATE POLICY "Permitir insercao de administradores"
    ON public.administradores
    FOR INSERT
    WITH CHECK (true);

DROP POLICY IF EXISTS "Permitir exclusao de administradores" ON public.administradores;
CREATE POLICY "Permitir exclusao de administradores"
    ON public.administradores
    FOR DELETE
    USING (true);
