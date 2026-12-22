# AGENTS.md — SFBJJ

Este arquivo define as instruções permanentes do workspace **SFBJJ** (Sistema de Gestão de Academia de Jiu-Jitsu — Sagrada Família Brasília Jiu-Jitsu).

## Regra Fundamental: Isolamento do Workspace

- Todo conhecimento, arquitetura, decisões e regras aqui descritos pertencem **exclusivamente ao projeto SFBJJ**.
- **Nunca** reutilize memórias, configurações, servidores MCP ou suposições de outros projetos/workspaces como se fizessem parte deste repositório.
- Sempre fundamente decisões na inspeção dos arquivos reais deste workspace.

## Visão Geral e Stack

- **Frontend:** React 19 + TypeScript (~6.0) + Vite 8 + Tailwind CSS 3 + `vite-plugin-pwa` (PWA instalável/offline).
- **Backend / BaaS:** Supabase (PostgreSQL, Edge Functions Deno em `supabase/functions/`), com fallback de envio de e-mail via PHP em `public/api/send-email.php` para hospedagem compartilhada (HostGator).
- **Exportação e Mídia:** `jspdf` (diplomas PDF), `jszip` (download em lote), `lucide-react`.
- **Container & Deploy:** Docker multi-stage (`node:20-alpine` → `nginx:stable-alpine`), `nginx.conf` SPA e CI/CD em `.github/workflows/deploy-hostgator.yaml` (disparado em push para `production-hostgator`).

## Mapa Rápido de Pastas

- `src/domain/`: modelos de domínio (`models/`) e contratos de repositório (`repositories/`).
- `src/application/`: contextos React (`contexts/`), hooks (`hooks/`) e serviços (`services/`).
- `src/infrastructure/`: cliente Supabase e cache local (`lib/supabaseClient.ts`) e repositórios concretos (`repositories/`).
- `src/presentation/`: layouts (`MainLayout.tsx`), páginas (`pages/`) e componentes por contexto (`components/`).
- `src/constants/` e `src/utils/`: regras IBJJF (`ibjjfRules.ts`, `ibjjfCalculator.ts`), formatadores e compressor de imagem.
- `supabase/migrations/`: migrações SQL numeradas sequencialmente (`00_` a `17_`, com exceção histórica de duas `06_`).
- `docs/`: documentação arquitetural (`docs/architecture/`), ADRs (`docs/adr/`) e arquivos históricos (`docs/archive/`).
- `.agents/skills/`: runbooks e procedimentos sob demanda específicos do SFBJJ.
- `.agents/hooks.json`: guardrails `PreToolUse` protegendo `.env` e comandos críticos.
- `docs/evals/golden-tasks.md`: benchmarks objetivos (Fase 5A) para validar qualidade dos agentes.

## Comandos Principais

- `npm run dev` — servidor de desenvolvimento Vite.
- `npm run typecheck` — verificação estática de tipos (`tsc -b --noEmit`).
- `npm run test` — execução dos testes automatizados (`node --test` em `tests/unit/`).
- `npm run lint` — verificação ESLint em `src/`.
- `npm run build` — checagem TypeScript (`tsc -b`) + build Vite em `dist/`.
- `npm run preview` — pré-visualização local do build.

## Invariantes de Segurança e Operação

- **Nunca** leia, exponha, registre em logs ou faça commit de `.env`, senhas, chaves ou dados reais/PII.
- Variáveis com prefixo `VITE_` são expostas no bundle público pelo Vite; **nunca** use `VITE_` para segredos de servidor (use `SMTP_*` sem prefixo no backend/Edge Functions).
- Alterações em `supabase/migrations/`, RLS, `authService.ts`, `public/api/send-email.php` e `.github/workflows/` exigem validação cuidadosa e aprovação explícita do usuário.
- Consulte [docs/architecture/overview.md](docs/architecture/overview.md) e os ADRs em `docs/adr/` antes de propor mudanças estruturais.
