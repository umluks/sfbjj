# Session Handoff — SFBJJ

## Última Atualização
- **Data:** 2026-12-23
- **Branch:** `feat/d61`
- **Escopo:** Implementação da arquitetura híbrida de comunicação via WhatsApp (links manuais `wa.me` + Meta Cloud API via Supabase Edge Functions).

## O que foi implementado
- **Utilitário e Serviço:** `src/utils/whatsapp.ts` (normalização, regra Kids -> responsável, builders de mensagem) e `src/application/services/whatsappService.ts` (disparos de aprovação, cobrança, confirmação de pagamento, graduação, ausência, comunicados, aniversário e alteração de aula + auditoria em `logs_envio_whatsapp`).
- **Backend Supabase:**
  - `supabase/migrations/20_whatsapp_comunicacao_e_logs.sql` (`whatsapp_opt_in` em `alunos` + tabela `logs_envio_whatsapp` com RLS).
  - `supabase/functions/send-whatsapp/index.ts` e `supabase/functions/whatsapp-webhook/index.ts`.
- **Integrações na UI/Contextos:** `src/constants/social.ts`, `ForgotPasswordModal.tsx`, `StudentsContext.tsx` (aprovação individual e em lote), `StudentTable.tsx` (ação rápida WhatsApp) e `FinancialPage.tsx` (confirmação automática ao pagar + botão de cobrança).
- **Testes e ADR:** `src/utils/whatsapp.test.ts`, `src/application/services/whatsappService.test.ts` e `docs/adr/0002-comunicacao-whatsapp-hibrida.md`.

## Próximos Passos Recomendados
- Aplicar `supabase/migrations/20_whatsapp_comunicacao_e_logs.sql` no ambiente Supabase.
- Configurar os secrets `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID` e `WHATSAPP_VERIFY_TOKEN` nas Edge Functions e cadastrar os templates `sfbjj_*` na Meta Cloud API.
- Configurar agendamentos (`pg_cron`) para lembretes diários (vencimentos, aniversários e ausência) caso deseje disparo periódico automático.
