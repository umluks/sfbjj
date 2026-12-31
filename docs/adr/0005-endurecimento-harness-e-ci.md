# ADR 0005 — Endurecimento do Harness Determinístico e Integração E2E no CI

- **Status:** Aceito
- **Data:** 2026-12-31

## Contexto
Após a sincronização do workspace (Fase 1), o projeto possuía `128` warnings acumulados no ESLint sem teto de regressão, testes E2E em Playwright (`e2e/smoke.spec.ts`) desconectados do `.github/workflows/ci.yml` e ausência de alerta arquitetural quando `src/presentation/` importava `src/infrastructure/` diretamente.

## Decisão
1. **Teto Regressivo no ESLint:** fixar `--max-warnings` no script `lint` (`package.json`) para impedir o surgimento de novos warnings enquanto a dívida pré-existente é reduzida gradualmente.
2. **Guarda de Camada em `src/presentation/`:** configurar `no-restricted-imports` como `warn` para `@/infrastructure/*` em `eslint.config.js`, sinalizando os 3 acoplamentos legados sem quebrar o build imediato.
3. **E2E Smoke no CI:** integrar `npx playwright install --with-deps chromium` e `npm run test:e2e` ao `.github/workflows/ci.yml` usando placeholders seguros para `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` no build de validação de PR.
4. **Manutenção da ADR 0004 (Fases 3–6):** manter **RAG (`pgvector`)**, **Multi-LLM**, **AI Evals** e **IA no produto / Fine-tuning** sob os gatilhos objetivos já definidos em `docs/adr/0004-criterios-evolucao-rag-multillm-ia.md`, priorizando a execução coordenada da `ADR 0003` (Auth + RLS) antes de qualquer feature de IA para usuários.

## Consequências
- **Positivas:** regressões de UI/build e novos desvios arquiteturais passam a ser detectados automaticamente em Pull Requests, mantendo custo adicional zero.
- **Pendências:** reduzir gradualmente os warnings até `0` e executar a migração de segurança `ADR 0003` com janela de manutenção.
