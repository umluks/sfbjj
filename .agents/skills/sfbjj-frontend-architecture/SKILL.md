---
name: sfbjj-frontend-architecture
description: Guia operacional de arquitetura, tipagem, roteamento por abas e PWA para alterações em `src/`. Use ao criar ou refatorar páginas, serviços, hooks, contextos ou componentes React no SFBJJ.
---

# Arquitetura Frontend — SFBJJ

## Camadas e Fronteiras (`src/`)

1. **`domain/` (`models/`, `repositories/`)**: tipos puros e interfaces de contrato. Não importe React, Vite ou `@supabase/supabase-js` aqui.
2. **`application/` (`contexts/`, `hooks/`, `services/`)**: regras de negócio e orquestração. Ao criar novos serviços ou refatorar existentes, defina/use interfaces de `src/domain/repositories/` em vez de importar `supabase` diretamente.
3. **`infrastructure/` (`lib/`, `repositories/`)**: implementação concreta com Supabase e cache local (`sfbjj_cache_` em `supabaseClient.ts`).
4. **`presentation/` (`layouts/`, `pages/`, `components/`)**: UI em Tailwind CSS. Evite aumentar páginas já extensas (`BatchGraduationPage.tsx`, `DashboardPage.tsx`, `StaffPage.tsx`, `TechniquesPage.tsx`); extraia subcomponentes para `src/presentation/components/<contexto>/`.

## Roteamento por Estado e Perfis

- A navegação principal usa `currentTab` em `src/App.tsx` (sem `react-router`).
- Sempre verifique permissões para os três perfis (`admin`, `teacher`, `student`) em `src/App.tsx`, `src/presentation/components/Sidebar.tsx` e componentes de `src/presentation/components/navigation/`.

## Padrões de Qualidade e PWA

- Evite novos `any`; utilize tipos de `src/domain/models/` ou `unknown`.
- Respeite o funcionamento offline/PWA (`isOffline` em `App.tsx`, fallback de cache em `supabaseClient.ts` e `vite.config.ts`).
- Ao alterar regras de graduação, peso ou cálculo de tempo na faixa, mantenha consistência entre `src/constants/ibjjfRules.ts`, `src/utils/ibjjfCalculator.ts` e componentes de `graduation/` e `profile/`.
