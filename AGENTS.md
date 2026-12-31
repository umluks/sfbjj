# AGENTS.md — SFBJJ

Este arquivo define as instruções oficiais para agentes de IA que operam neste workspace (`SFBJJ`).

## 1. Isolamento Absoluto do Workspace

- Todo o conhecimento, decisões arquiteturais, regras de negócio e memórias deste projeto pertencem **exclusivamente** a este repositório (`SFBJJ`).
- Nunca misture, cite ou reaproveite código, caminhos, memórias ou padrões de outros workspaces.
- Baseie toda análise apenas nos arquivos presentes neste repositório e nas saídas de comandos executados aqui.

## 2. Visão Geral e Stack

- **Aplicação:** Sistema de Gestão de Academia de Jiu-Jitsu (**Distrito61 BJJ** / SFBJJ) em formato PWA.
- **Frontend:** React 19, TypeScript 6, Vite 8 (`@/*` -> `src/*`), Tailwind CSS 3.4, Lucide React, jsPDF, JSZip, `qrcode`, `vite-plugin-pwa`.
- **Backend / BaaS:** Supabase (PostgreSQL 15, Auth, Storage, RLS, Edge Functions em Deno em `supabase/functions/`: `send-email`, `send-whatsapp`, `whatsapp-webhook`).
- **Deploy / Infra:** CI em Pull Requests para `main` (`.github/workflows/ci.yml`), deploy estático na HostGator via FTP (`.github/workflows/deploy-hostgator.yaml`) e suporte containerizado multi-stage (`Dockerfile` + `nginx.conf` + `docker-compose.yml`).

## 3. Arquitetura de Camadas (`src/`)

Respeite a separação de responsabilidades existente:

- `src/domain/`: modelos/tipos (`models/`), contratos de repositórios (`repositories/`) e motores puros (`services/`). Sem dependência de UI ou Supabase.
- `src/application/`: casos de uso (`useCases/`), serviços (`services/`), hooks (`hooks/`) e contextos React (`contexts/`).
- `src/infrastructure/`: cliente Supabase (`lib/supabaseClient.ts`) e implementações concretas de repositórios (`repositories/`).
- `src/presentation/`: páginas (`pages/`), layouts (`layouts/`) e componentes (`components/`).
- `src/constants/` e `src/utils/`: constantes (ex.: regras IBJJF) e funções utilitárias puras (ex.: `formatters.ts`, `ibjjfCalculator.ts`).

## 4. Comandos Oficiais

- `npm run dev` — servidor de desenvolvimento Vite.
- `npm run lint` — validação ESLint em `src/`.
- `npm run typecheck` — verificação de tipos TypeScript (`tsc --noEmit`).
- `npm test` — execução da suíte de testes unitários (`vitest run`).
- `npm run test:e2e` — execução dos testes E2E (`playwright test`, requer build prévio para `vite preview`).
- `npm run build` — `tsc -b && vite build`.
- `.\supabase.exe start | stop | status | db reset` — gerenciamento do Supabase local (requer Docker).

## 5. Regras de Segurança e Integridade

- **Segredos:** nunca commite `.env`, `.env.*` ou artefatos de `dist/`. Nunca use prefixo `VITE_` para senhas ou chaves privadas (variáveis `VITE_*` são expostas no bundle cliente).
- **Migrations SQL:** `supabase/migrations/` contém migrations sequenciais já aplicadas. Nunca edite migrations antigas sem solicitação explícita; crie uma nova migration para alterações de schema ou políticas RLS.
- **Edge Functions:** apenas `supabase/functions/` utiliza runtime Deno. Não aplique configurações Deno ao restante do projeto Node/Vite.
- **Dados sensíveis:** o sistema manipula CPFs, dados financeiros e dados de alunos menores (categoria Kids). Respeite RLS e evite expor PII em logs ou respostas.

## 6. Fluxo de Trabalho e Critério de Conclusão

1. Leia `.agents/context/project-brief.md` e `.agents/context/session-handoff.md` ao iniciar tarefas complexas.
2. Planeje alterações de forma cirúrgica antes de editar.
3. Antes de declarar qualquer alteração de código concluída, execute e valide:
   - `npm run lint`
   - `npm run typecheck`
   - `npm test`
   - `npm run build` (quando houver mudanças estruturais ou de bundling)
4. Registre decisões arquiteturais relevantes em `docs/adr/` (seguindo o padrão em `docs/adr/README.md`) e atualize `.agents/context/session-handoff.md` ao final de entregas relevantes.
