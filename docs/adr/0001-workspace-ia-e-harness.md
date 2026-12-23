# ADR 0001 — Estratégia Enxuta de Ecossistema de IA e Harness de Validação

- **Status:** Aceito
- **Data:** 2026-12-22

## Contexto
O projeto SFBJJ (~19.600 LOC em 118 arquivos `src/`, 19 migrations Supabase e 1 Edge Function) não possuía contexto estruturado para agentes de IA, nem suíte de testes automatizados, nem validação de lint/testes em Pull Requests. Além disso, `.env` e `dist/` estavam rastreados no Git.

## Decisão
Adotar uma estratégia **local-first, determinística e de custo adicional zero**:
1. **Contexto em Markdown versionado (`AGENTS.md`, `.agents/context/`, `docs/adr/`)** em vez de banco vetorial/RAG, pois o tamanho atual do repositório cabe com folga em busca lexical + leitura direcionada.
2. **Harness determinístico** com ESLint, TypeScript (`tsc --noEmit`), Vitest e GitHub Actions (`ci.yml`) em vez de frameworks de avaliação de LLM.
3. **Sem Multi-LLM Gateway ou Fine-tuning** enquanto não houver features de IA em produção no produto ou escala que justifique complexidade operacional.

## Consequências
- **Positivas:** Custo zero de infraestrutura extra, menor consumo de tokens por sessão, detecção automática de regressões nas regras críticas (IBJJF, formatadores) e isolamento absoluto do contexto no repositório.
- **Negativas / Trade-offs:** Exige disciplina para manter `AGENTS.md` e `session-handoff.md` atualizados quando a arquitetura evoluir.
