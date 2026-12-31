-- 23_modo_manutencao.sql
-- Cria tabela singleton de configurações globais do sistema (incluindo modo manutenção)

CREATE TABLE IF NOT EXISTS public.configuracoes_sistema (
    id TEXT PRIMARY KEY,
    em_manutencao BOOLEAN NOT NULL DEFAULT false,
    mensagem_manutencao TEXT NOT NULL DEFAULT 'Estamos realizando melhorias no sistema da Distrito61 BJJ. Voltaremos em breve.',
    atualizado_em TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    atualizado_por TEXT
);

ALTER TABLE public.configuracoes_sistema ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Leitura publica configuracoes_sistema" ON public.configuracoes_sistema;
CREATE POLICY "Leitura publica configuracoes_sistema"
    ON public.configuracoes_sistema
    FOR SELECT
    USING (true);

DROP POLICY IF EXISTS "Gerenciamento configuracoes_sistema" ON public.configuracoes_sistema;
CREATE POLICY "Gerenciamento configuracoes_sistema"
    ON public.configuracoes_sistema
    FOR ALL
    USING (true)
    WITH CHECK (true);

INSERT INTO public.configuracoes_sistema (id, em_manutencao, mensagem_manutencao)
VALUES (
    'default',
    false,
    'Estamos realizando melhorias no sistema da Distrito61 BJJ. Voltaremos em breve.'
)
ON CONFLICT (id) DO NOTHING;
