# AGENTS.md — Regras de Frontend (`src/`)

## Arquitetura e Camadas

- O frontend segue divisão em camadas (`domain`, `application`, `infrastructure`, `presentation`).
- **Regra para novos códigos:**
  - `src/domain/` deve permanecer livre de dependências de React, Vite ou `@supabase/supabase-js`.
  - Novos serviços em `src/application/services/` devem depender de interfaces em `src/domain/repositories/` sempre que possível; evite ampliar acoplamento direto com `supabaseClient.ts`.
  - Páginas extensas em `src/presentation/pages/` (como `BatchGraduationPage.tsx` e `DashboardPage.tsx`) devem ter novos blocos extraídos para componentes focados em `src/presentation/components/<domínio>/`.

## Navegação e Perfis

- O roteamento principal da SPA é baseado em estado (`currentTab` em `src/App.tsx`), não utilizando `react-router`.
- Perfis suportados (`LoggedUser['role']`): `'admin' | 'teacher' | 'student'`. Toda nova aba ou ação precisa respeitar as guardas por perfil em `App.tsx`, `Sidebar.tsx` e componentes de navegação mobile.

## Qualidade e TypeScript

- Evite introduzir novos `any`; prefira tipos explícitos de `src/domain/models/` ou `unknown` com type guards.
- Mantenha compatibilidade PWA/offline: chamadas ao Supabase devem tratar falhas de rede graciosamente (referência: cache local em `src/infrastructure/lib/supabaseClient.ts` e estado `isOffline` em `src/App.tsx`).
- Antes de concluir alterações em `src/`, valide com `npm run lint` e `npm run build` (quando autorizado).
