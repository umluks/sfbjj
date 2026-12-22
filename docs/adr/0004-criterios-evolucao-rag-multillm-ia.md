# ADR 0004 — Critérios Objetivos para Evolução Futura (RAG, Multi-LLM, AI Evals e IA no Produto)

- **Status:** Aceito
- **Data:** 2026-12-21
- **Contexto:** Na avaliação estratégica do ecossistema de IA do SFBJJ, constatou-se que o repositório possui ~19,8 mil linhas TypeScript e 452 linhas SQL, sem features de IA no produto.

## Decisão

Não implementar **RAG vetorial**, **gateway Multi-LLM**, **frameworks pesados de evals de LLM**, **modelos locais**, **fine-tuning** nem **IA integrada ao produto** neste estágio.

## Gatilhos Objetivos para Reavaliação

| Capacidade | Gatilho mínimo para reconsiderar implementação | Solução preferencial quando o gatilho ocorrer |
| :--- | :--- | :--- |
| **RAG Vetorial** | Base superar ~80.000 linhas de código/docs ou incorporar dezenas de PDFs/manuais externos consultados com frequência | Busca híbrida com `pgvector` no próprio Supabase (evitando novo banco vetorial) |
| **Gateway Multi-LLM** | Produto SFBJJ passar a consumir 2+ provedores de LLM em produção com necessidade de failover/controle de cota por tenant | Edge Function backend + abstração leve ou gateway gerenciado |
| **Frameworks de Evals LLM** | Existência de prompts/fluxos generativos em produção com usuários reais | Suíte automatizada (ex.: Promptfoo) integrada ao CI |
| **IA no Produto** | Segurança (Supabase Auth + RLS real) estabilizada + demanda validada dos alunos/professores com orçamento recorrente aprovado | Chamadas exclusivamente via Supabase Edge Functions, sem chaves no frontend e com proteção LGPD para dados de menores (`Kids`) |
| **Fine-tuning** | Tarefa recorrente comprovadamente impossível via prompt engineering + RAG com dataset curado (> 1.000 exemplos validados) | Avaliar apenas após esgotar RAG + prompt caching |
