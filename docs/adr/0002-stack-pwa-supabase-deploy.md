# ADR 0002 — Stack Atual (SPA/PWA + Supabase + Deploy Dual HostGator/Docker)

- **Status:** Documentado (Estado Vigente)
- **Data:** 2026-12-21
- **Contexto:** A documentação anterior (`README.md`) estava parcialmente desatualizada em relação ao pipeline real de CI/CD, numeração das migrações SQL e organização interna do `src/`.

## Decisão Vigente Registrada

1. **Frontend SPA/PWA:** React 19 + TypeScript + Vite 8 + Tailwind CSS + `vite-plugin-pwa` com roteamento interno por estado (`currentTab` em `src/App.tsx`).
2. **Backend:** Supabase (PostgreSQL + Edge Functions Deno) combinado com endpoint PHP (`public/api/send-email.php`) para compatibilidade SMTP em hospedagem compartilhada.
3. **Pipeline Unificado:** `.github/workflows/deploy-hostgator.yaml` realiza build único, deploy FTP para HostGator e build/push da imagem `umluks/sfbjj-app` no Docker Hub em pushes para `production-hostgator`.

## Pontos de Evolução Mapeados (Próximas Fases)

- Introduzir CI em Pull Requests com `lint`, `typecheck` e testes unitários (Vitest) antes do merge.
- Planejar substituição gradual da autenticação customizada + RLS aberto (`FOR ALL USING (true)`) por autenticação com hash seguro / Supabase Auth e políticas RLS restritivas.
