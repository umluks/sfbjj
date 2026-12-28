# ADR 001 — Transformação de Produto, Arquitetura da Informação e Design System Distrito 61

- **Data:** 2026-12-28
- **Status:** Aceita e Implementada

## Contexto
A aplicação operava com páginas monolíticas (`DashboardPage.tsx` com 1.366 linhas, `BatchGraduationPage.tsx` com 1.032 linhas, `FinancialPage.tsx` com 1.030 linhas), sem sincronização de URL no navegador, com 28 diálogos nativos (`alert`/`window.confirm`) coexistindo com o sistema de feedback e identidade visual fragmentada.

## Decisões
1. **Roteamento Leve por Hash (`useHashRouter`):** Sincronização de `currentTab` com `window.location.hash` (`#/<tab>`) e `sessionStorage`, preservando compatibilidade com hospedagem estática (Nginx/HostGator/PWA) sem adicionar dependência externa.
2. **Arquitetura da Informação por 4 Domínios (`navConfig.ts`):** Reorganização dos módulos em `Central`, `Pessoas & Evolução`, `Financeiro` e `Tatame & Academia`, direcionando Professores para a Central do Tatame (`dashboard`) e Alunos para a Minha Central (`my-journey`), além de Busca Rápida (`Ctrl+K`) via `QuickSearchModal`.
3. **Decomposição do Dashboard:** Extração de `PendingStudentsModal`, `NoticeComposerModal` e `BirthdaysPanel`, com filtro de período (`Hoje`, `7 dias`, `Mês atual`, `Ano`), faixa de atenção imediata e atalhos operacionais.
4. **Unificação de Regras e Utilitários:** `BatchGraduationPage` passou a reutilizar `promoteStudentUseCase` e `StudentFormModal` passou a reutilizar `parseSafeDate` e `getDurationFriendly` de `@/utils/formatters`.
5. **Substituição Integral de Diálogos Nativos:** Todas as chamadas `alert()` e `window.confirm()` na camada de apresentação e `AuthContext` foram migradas para `useToast()` e `<ConfirmDialog>`.

## Consequências
- Navegação previsível com histórico do navegador, redução de duplicação de código, conformidade com a paleta oficial (`#111111`, `#F5F5F5`, `#777777`, `#D4AF37`) e preservação integral dos contratos Supabase e regras de negócio.
