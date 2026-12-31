# Project Brief — Distrito61 BJJ (SFBJJ)

## Propósito
Sistema interno de gestão para a academia **Distrito61 BJJ — Lucas dos Anjos Team** (anteriormente SFBJJ) com perfis **Administrador**, **Professor** e **Aluno**, operando como PWA instalável com suporte offline e roteamento leve por hash (`useHashRouter`).

## Módulos Principais
- **Autenticação & Segurança:** Login híbrido (e-mail para admin/professor ou CPF com máscara para aluno) e controle de modo manutenção (`MaintenancePage` + `systemConfigService`).
- **Alunos & Graduações:** Cadastro (Kids/Adulto), peso, calculadora IBJJF (`src/utils/ibjjfCalculator.ts`), motores de domínio (`GraduationEligibilityEngine`, `GraduationRulesEngine`), promoção via `PromoteStudentUseCase`, histórico de graduações com tempo na faixa, promoção em lote e diplomas em PDF/ZIP (`jsPDF` + `JSZip`).
- **Frequência & Grade:** Check-in em tempo real (incluindo check-in externo), relatório de assiduidade e grade de horários/turmas.
- **Currículo de Técnicas:** Biblioteca por público/classificação com fluxo de sugestão e validação por administrador.
- **Financeiro & Campanhas:** Faturamento mensal, fluxo de caixa, mensalidades, cobrança Pix com QR Code (`PublicPixPage`, `src/utils/pix.ts`) e gestão de campanhas/vendas.
- **Comunicação & Notificações:** Central de notificações multiperfil + mural, envio de e-mail via Edge Function (`supabase/functions/send-email/index.ts`) / PHP legado e comunicação híbrida WhatsApp (`wa.me` + Meta Cloud API via `send-whatsapp` e `whatsapp-webhook`).

## Pontos de Atenção Conhecidos
- Credenciais SMTP (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`) e tokens WhatsApp (`WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_VERIFY_TOKEN`) devem ficar apenas nos secrets das Edge Functions no Supabase, nunca com prefixo `VITE_`.
- A migração para Supabase Auth + RLS restritiva está planejada na `docs/adr/0003-plano-migracao-auth-rls.md` e deve ser executada de forma coordenada com backup e janela de manutenção.
- Alterações em regras de domínio (`src/domain/`, `src/utils/`, `src/constants/`) e serviços devem ser cobertas por testes unitários em Vitest.
