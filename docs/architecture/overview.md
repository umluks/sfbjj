# Visão Geral da Arquitetura — SFBJJ

Este documento consolida a arquitetura atual observada no repositório **SFBJJ** e serve como referência técnica central para desenvolvedores e agentes de IA.

## 1. Visão Macro e Runtime

- **Tipo de aplicação:** Single Page Application (SPA) + Progressive Web App (PWA) construída com React 19, TypeScript e Vite 8 (`vite-plugin-pwa`).
- **Persistência e BaaS:** Supabase (PostgreSQL + Edge Functions Deno em `supabase/functions/send-email`).
- **Hospedagem e Distribuição:**
  - **HostGator (hospedagem estática + PHP):** artefatos gerados em `dist/` publicados via FTP em `.github/workflows/deploy-hostgator.yaml`, utilizando `public/api/send-email.php` como endpoint primário de envio SMTP.
  - **Docker / Nginx:** imagem multi-stage (`Dockerfile` + `nginx.conf`) publicada no Docker Hub (`umluks/sfbjj-app`) no mesmo workflow.

## 2. Organização em Camadas (`src/`)

| Camada | Diretório | Responsabilidade | Observação atual (estado real) |
| :--- | :--- | :--- | :--- |
| **Domain** | `src/domain/models/`, `src/domain/repositories/` | Contratos de entidades (`Aluno`, `Professor`, `Administrador`, `Pagamento`, `Frequencia`, `Turma`, `Aula`, `Aviso`, `Technique`, `AppNotification`, `DiplomaConfig`) e interfaces de repositório (`I*Repository`, incluindo `INotificationRepository` e `ITechniqueRepository`) | Camada isolada por regra ESLint `no-restricted-imports` |
| **Application** | `src/application/contexts/`, `hooks/`, `services/` | Estados globais (`AuthContext`, `StudentsContext`), hooks (`useClasses`, `useAnnouncements`, `usePWAInstall`, `useAuth`) e serviços de negócio (`authService`, `emailService`, `diplomaService`, `studentService`, etc.) | Serviços ainda instanciam/importam diretamente implementações ou `supabase` de `src/infrastructure/` |
| **Infrastructure** | `src/infrastructure/lib/`, `repositories/` | Cliente Supabase, cache em `localStorage` com prefixo `sfbjj_cache_` (`supabaseClient.ts`), helper de erros e repositórios concretos | Cache local expira dados frescos em 5 min (`300000 ms`) e remove campos Base64 > 500 chars para proteger cota |
| **Presentation** | `src/presentation/layouts/`, `pages/`, `components/` | Interface responsiva (Desktop Sidebar + Mobile `BottomNavigation` / `MoreMenuSheet`), Landing Page e páginas operacionais | Algumas páginas são extensas (`BatchGraduationPage.tsx`, `DashboardPage.tsx`, `StaffPage.tsx`, `TechniquesPage.tsx`) |
| **Domain Helpers** | `src/constants/`, `src/utils/` | Regras IBJJF (`ibjjfRules.ts`, `ibjjfCalculator.ts`), formatadores e compressão de imagem | Núcleo determinístico prioritário para futura cobertura de testes |

## 3. Navegação e Controle de Acesso

- O roteamento é controlado por estado (`currentTab` em `src/App.tsx`), sem `react-router`.
- **Perfis (`LoggedUser['role']`):**
  - `admin`: aba inicial `dashboard`; acesso total (alunos, graduação em lote, equipe, financeiro, currículo, frequência, grade, sistema de graduação, contato).
  - `teacher`: aba inicial `schedule`; acesso a `profile`, `schedule`, `students`, `attendance-report`, `teachers`, `techniques`, `contact`, `graduation-system`, `landing`.
  - `student`: aba inicial `profile`; acesso a `profile`, `my-journey`, `my-attendance`, `my-graduations`, `techniques`, `schedule`, `contact`, `graduation-system`, `landing`.

## 4. Fluxos Críticos e Pontos de Atenção

### 4.1 Autenticação e RLS
- `src/application/services/authService.ts` autentica administratores e professores por e-mail e alunos por CPF consultando diretamente as tabelas `administradores`, `professores` e `alunos` com comparação de senha em texto plano (fallback `#sfbjj2026` quando sem senha).
- Por não utilizar Supabase Auth nativo, as migrações `10_curriculo_e_rls.sql` e `17_validacao_tecnicas_e_notificacoes.sql` mantêm políticas `FOR ALL USING (true)`. A migração para autenticação com hash/Supabase Auth e RLS restritivo é prioridade arquitetural pós-criação de testes.

### 4.2 Envio de E-mail (Notificações)
- `src/application/services/emailService.ts` tenta primeiro `POST /api/send-email.php` (configurável por `VITE_EMAIL_API_URL`) e faz fallback para `supabase.functions.invoke('send-email')`, gravando auditoria na tabela `logs_envio_email`.
- Ambos os backends leem preferencialmente `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER` e `SMTP_PASS` (mantendo `VITE_SMTP_*` apenas como fallback legado).

### 4.3 Banco de Dados (`supabase/migrations/`)
- Existem **19 arquivos SQL** (`00_` a `17_`, com duplicidade histórica do prefixo `06_`: `06_atualizar_status_pendente.sql` e `06_foto_e_cbjj_professor.sql`).
- Principais tabelas: `alunos`, `graduacoes_historico`, `graduacoes` (lote), `professores`, `administradores`, `pagamentos`, `turmas`, `aulas`, `frequencias`, `avisos`, `tecnicas`, `configuracoes_diploma`, `logs_envio_email`, `notificacoes`.
