---
name: sfbjj-release-checklist
description: Checklist de build, variáveis de ambiente, Docker e deploy unificado (HostGator FTP + Docker Hub) no SFBJJ. Use ao preparar releases ou alterar CI/CD, Dockerfile, nginx.conf ou serviço de e-mail.
---

# Checklist de Release e Deploy — SFBJJ

## Pipeline Oficial

- O workflow ativo está em `.github/workflows/deploy-hostgator.yaml` e é disparado em `push` na branch `production-hostgator`.
- Etapas executadas:
  1. `build` (Node 22, `npm ci`, `npm run build` com `VITE_APP_VERSION`).
  2. `deploy-hostgator` (upload de `dist/` via FTP usando secrets `FTP_HOST`, `FTP_USER`, `FTP_PASS`).
  3. `deploy-dockerhub` (build multi-stage de `Dockerfile` e push para `umluks/sfbjj-app` com tags `latest` e `1.0.<run_number - 35>`).

## Verificações Pré-Release

1. Rodar `npm run lint` e `npm run build` localmente sem erros.
2. Conferir que nenhuma variável sensível usa prefixo `VITE_` no frontend (apenas `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_PLATFORM_URL`, `VITE_EMAIL_API_URL`, `VITE_APP_VERSION` e variáveis opcionais do feed Instagram pertencem ao cliente).
3. Se houver mudança no envio de e-mails, validar ambos os caminhos de `emailService.ts`:
   - Primário: `public/api/send-email.php` (ambiente HostGator).
   - Fallback: `supabase/functions/send-email/index.ts` (Edge Function Deno).
4. Confirmar que `.env` e `dist/` permanecem ignorados pelo Git (`git status`).
