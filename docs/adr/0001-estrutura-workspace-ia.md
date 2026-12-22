# ADR 0001 — Estrutura de Governança e Isolamento do Workspace para IA

- **Status:** Aceito
- **Data:** 2026-12-21
- **Contexto:** O workspace `sfbjj` (~19,8k linhas TypeScript + 452 linhas SQL) não possuía arquivos de contexto para agentes de IA, gerando redescoberta repetitiva de arquitetura a cada sessão e acúmulo de artefatos temporários (`implementation_plan.md`, `task.md`, `walkthrough.md`) na raiz do repositório.

## Decisão

1. Adotar estrutura nativa do **Antigravity** versionada exclusivamente neste repositório:
   - `AGENTS.md` na raiz e regras específicas em `src/AGENTS.md` e `supabase/AGENTS.md`.
   - Skills sob demanda em `.agents/skills/` para runbooks recorrentes (migrações SQL, arquitetura frontend e release).
   - Documentação arquitetural e ADRs em `docs/architecture/` e `docs/adr/`.
   - Artefatos históricos de planejamento arquivados em `docs/archive/`.
2. Estabelecer regra estrita de **isolamento absoluto do workspace**: nenhum agente deve importar memórias, configurações globais ou servidores MCP externos como se fossem parte do projeto SFBJJ.
3. Adiar **RAG vetorial, gateway Multi-LLM, frameworks completos de eval e fine-tuning** até que o volume de código/documentação ou features de IA no produto justifiquem o custo operacional.

## Consequências

- **Positivas:** onboarding imediato de agentes com custo adicional de US$ 0/mês; fonte única de verdade versionada no Git; proteção contra poluição da raiz e perda de contexto entre sessões.
- **Obrigações:** manter `AGENTS.md` conciso (< 24 KB) e atualizar `docs/architecture/overview.md` ou criar novos ADRs quando houver mudança estrutural.
