# Visão Geral da Arquitetura — Distrito61 BJJ (SFBJJ)

Este documento consolida a arquitetura atual observada no repositório **SFBJJ / Distrito61 BJJ** e serve como referência técnica central para desenvolvedores e agentes de IA.

## 1. Visão Macro e Runtime

- **Tipo de aplicação:** Single Page Application (SPA) + Progressive Web App (PWA) construída com React 19, TypeScript 6 e Vite 8 (`vite-plugin-pwa`).
- **Persistência e BaaS:** Supabase (PostgreSQL + Storage + Edge Functions Deno em `supabase/functions/`: `send-email`, `send-whatsapp`, `whatsapp-webhook`).
- **Hospedagem e Distribuição:**
  - **HostGator (hospedagem estática):** artefatos gerados em `dist/` publicados via FTP por `.github/workflows/deploy-hostgator.yaml` em pushes na `main`.
  - **CI em Pull Requests:** `.github/workflows/ci.yml` exige origem na branch `develop` e executa `lint`, `typecheck`, `test` e `build`.
  - **Containerização:** `Dockerfile` (multi-stage com Nginx) + `nginx.conf` + `docker-compose.yml` disponíveis para execução ou publicação em container.

## 2. Organização em Camadas (`src/`)

| Camada | Diretório | Responsabilidade | Observação atual (estado real) |
| :--- | :--- | :--- | :--- |
| **Domain** | `src/domain/models/`, `repositories/`, `services/` | Entidades (`Aluno`, `Professor`, `Administrador`, `Pagamento`, `Frequencia`, `Turma`, `Aula`, `Aviso`, `Technique`, `AppNotification`, `DiplomaConfig`, `Campaign`, `SystemConfig`), contratos `I*Repository` e motores puros (`GraduationEligibilityEngine`, `GraduationRulesEngine`) | Camada isolada por regra ESLint `no-restricted-imports` |
| **Application** | `src/application/contexts/`, `hooks/`, `services/`, `useCases/` | Contextos (`AuthContext`, `StudentsContext`, `GraduationContext`), hooks (`useClasses`, `useAnnouncements`, `usePWAInstall`, `useAuth`, `useStudentNotifications`), casos de uso (`GetGraduationDashboardUseCase`, `GetGraduationHistoryUseCase`, `GetStudentEligibilityUseCase`, `PromoteStudentUseCase`) e serviços de aplicação | Serviços ainda importam implementações/cliente de `src/infrastructure/` |
| **Infrastructure** | `src/infrastructure/lib/`, `auth/`, `repositories/`, `services/` | Cliente Supabase com cache local (`supabaseClient.ts`), gestão de sessão (`tokenService.ts`), helper de erros (`errorHelper.ts`), repositórios concretos e serviços externos (`viaCepService.ts`, `qrValidationService.ts`) | Cache local com prefixo `sfbjj_cache_` expira em 5 min (`300000 ms`) e omite Base64 > 500 chars |
| **Presentation** | `src/presentation/layouts/`, `navigation/`, `pages/`, `components/`, `hooks/` | `MainLayout`, `useHashRouter`, `navConfig` (4 domínios), `QuickSearchModal` (`Ctrl+K`), primitivos em `components/ui/`, Landing Page e páginas operacionais (incl. `PublicPixPage`, `MaintenancePage`) | Diálogos nativos (`alert`/`confirm`) substituídos por `ToastProvider` e `ConfirmDialog` |
| **Domain Helpers** | `src/constants/`, `src/utils/` | Regras IBJJF (`ibjjfRules.ts`, `ibjjfCalculator.ts`), `pix.ts`, `whatsapp.ts`, `formatters.ts`, `errorMessage.ts`, `imageCompressor.ts` | Núcleo determinístico com cobertura de testes unitários em Vitest |

## 3. Navegação e Controle de Acesso

- O roteamento é sincronizado com `window.location.hash` e `sessionStorage` via `src/presentation/navigation/useHashRouter.ts`, sem `react-router`.
- Os módulos são organizados em 4 domínios em `src/presentation/navigation/navConfig.ts` (`central`, `pessoas`, `financeiro`, `tatame`).
- **Perfis (`LoggedUser['role']`):**
  - `admin`: aba inicial `dashboard`; acesso total (alunos, graduação em lote, equipe, financeiro, currículo, frequência, grade, sistema de graduação, contato).
  - `teacher`: aba inicial `dashboard` (Central do Tatame); acesso operacional a alunos, chamada, equipe, currículo, grade, graduações e comunicados.
  - `student`: aba inicial `my-journey`; acesso a `profile`, `my-journey`, `my-attendance`, `my-graduations`, `techniques`, `schedule`, `contact`, `graduation-system`, `landing`.

## 4. Fluxos Críticos e Pontos de Atenção

### 4.1 Autenticação e RLS
- `src/application/services/authService.ts` autentica administradores/professores por e-mail e alunos por CPF consultando diretamente `administradores`, `professores` e `alunos` com comparação de senha em texto plano (fallback `#sfbjj2026` quando sem senha).
- Políticas RLS permissivas (`USING (true)` / `WITH CHECK (true)`) permanecem ativas até a execução coordenada da migração planejada em `docs/adr/0003-plano-migracao-auth-rls.md`.

### 4.2 Comunicação (E-mail e WhatsApp)
- **E-mail (`emailService.ts`):** tenta `POST /api/send-email.php` (configurável por `VITE_EMAIL_API_URL`) e faz fallback para `supabase.functions.invoke('send-email')`, gravando auditoria em `logs_envio_email`.
- **WhatsApp (`whatsappService.ts` + `whatsapp.ts`):** fluxo híbrido (`wa.me` manual e Meta WhatsApp Cloud API via Edge Functions `send-whatsapp` e `whatsapp-webhook`), respeitando `whatsappOptIn` e priorizando responsável na categoria Kids (`docs/adr/0002-comunicacao-whatsapp-hibrida.md`).

### 4.3 Banco de Dados (`supabase/migrations/`)
- Existem **26 arquivos SQL** (`00_` a `24_`, com duplicidade histórica nos prefixos `06_` e `18_` — nunca renomear arquivos já aplicados; novas migrations devem seguir `25_`, `26_`, etc.).
- Cobertura de schema inclui alunos, graduações, histórico e elegibilidade, professores, administradores, pagamentos, campanhas/vendas, turmas, aulas, frequências, check-in externo, avisos, técnicas, notificações multiperfil, configurações de diploma, modo manutenção e logs de e-mail/WhatsApp.
