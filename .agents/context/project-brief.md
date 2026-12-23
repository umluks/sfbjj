# Project Brief — SFBJJ

## Propósito
Sistema interno de gestão para a academia **Sagrada Família Brasília Jiu-Jitsu (SFBJJ)** com perfis **Administrador**, **Professor** e **Aluno**, operando como PWA instalável com suporte offline.

## Módulos Principais
- **Autenticação:** Login híbrido (e-mail ou CPF com máscara) via Supabase Auth.
- **Alunos & Graduações:** Cadastro (Kids/Adulto), peso, calculadora IBJJF (`src/utils/ibjjfCalculator.ts`), histórico de graduações com tempo na faixa, promoção em lote e diplomas em PDF/ZIP (`jsPDF` + `JSZip`).
- **Frequência & Grade:** Check-in em tempo real, relatório de assiduidade e grade de horários/turmas.
- **Currículo de Técnicas:** Biblioteca por público/classificação com fluxo de sugestão e validação por administrador.
- **Financeiro:** Faturamento mensal, fluxo de caixa, mensalidades e saldo acumulado.
- **Notificações & E-mail:** Avisos in-app/push e envio de e-mail via Edge Function (`supabase/functions/send-email/index.ts`).

## Pontos de Atenção Conhecidos
- O `.env.example` possui referência histórica a `VITE_SMTP_*`; credenciais SMTP reais devem ficar apenas nos secrets da Edge Function (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`).
- Alterações em regras de domínio (`src/utils/`, `src/constants/`) devem ser cobertas por testes unitários em Vitest.
