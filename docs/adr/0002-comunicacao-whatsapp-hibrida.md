# ADR 0002 — Comunicação Híbrida via WhatsApp (wa.me + Meta Cloud API)

- **Data:** 2026-12-23
- **Status:** Aceito
- **Branch:** `feat/d61`

## Contexto
O SFBJJ possuía apenas links estáticos `wa.me` isolados para suporte (`ContactPage`, `ForgotPasswordModal`) e nenhum mecanismo centralizado ou automatizado para notificações financeiras, aprovações de cadastro, avisos acadêmicos e atendimento de responsáveis (categoria Kids).

## Decisão
Adotar uma arquitetura híbrida em camadas:
1. **Utilitário puro (`src/utils/whatsapp.ts`):** normalização de telefones brasileiros (`55` + DDD + número), resolução de destino para alunos Kids (priorizando `contatoEmergenciaTel`) e geração padronizada de URLs `wa.me` e mensagens.
2. **Serviço de aplicação (`src/application/services/whatsappService.ts`):** orquestra envios manuais (`openManualWhatsApp`) e automáticos via templates oficiais da **Meta WhatsApp Cloud API**, respeitando `whatsappOptIn` (LGPD) e gravando auditoria em `logs_envio_whatsapp`.
3. **Edge Functions (`supabase/functions/send-whatsapp` e `whatsapp-webhook`):** mantêm `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID` e `WHATSAPP_VERIFY_TOKEN` exclusivamente em secrets do servidor (sem exposição `VITE_*`), além de atualizar status de entrega/leitura e opt-out.
4. **Migration (`supabase/migrations/20_whatsapp_comunicacao_e_logs.sql`):** adiciona `whatsapp_opt_in` em `alunos` e cria `logs_envio_whatsapp` com RLS.

## Consequências
- **Positivas:** zero risco de banimento por automação não oficial; fallback manual imediato (`manualUrl`) mesmo se a API não estiver configurada; proteção de menores na categoria Kids.
- **Pendências operacionais:** exige configuração dos secrets da Meta Cloud API no Supabase e aprovação dos templates `sfbjj_*` no Meta Business Suite para disparos automáticos em produção.
