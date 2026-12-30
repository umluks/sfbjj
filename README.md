# Distrito61 BJJ — Sistema de Gestão de Academia de Jiu-Jitsu

O **Distrito61 BJJ** (Lucas dos Anjos Team) é um sistema de gestão interna desenvolvido sob medida para academias de Brazilian Jiu-Jitsu. A aplicação integra administração de alunos, controle financeiro (mensalidades, Pix e campanhas), emissão de diplomas em PDF/ZIP, controle de presenças/frequência, currículo de técnicas, grade de horários, central de notificações multiperfil e acompanhamento individual da jornada dos atletas.

A aplicação opera como uma **Progressive Web App (PWA)** instalável e responsiva, com suporte offline, roteamento por URL (`hash router`) e identidade visual oficial (**Preto Carbono `#111111`**, **Branco Gelo `#F5F5F5`**, **Cinza `#777777`** e **Dourado `#D4AF37`**).

---

## 🚀 Funcionalidades Principais

O sistema possui controle de acesso baseado em três perfis (**Administrador**, **Professor** e **Aluno**), busca rápida global (`Ctrl+K`) e uma **Central de Notificações** bidirecional:

### 🔐 Autenticação, Navegação e Comunicação
- **Login Híbrido (CPF / E-mail):** Autenticação de alunos por CPF com máscara dinâmica (`000.000.000-00`) e de professores/administradores por e-mail.
- **Roteamento Leve (`useHashRouter`):** Sincronização com `window.location.hash` e `sessionStorage`, garantindo histórico do navegador funcional e compatibilidade com hospedagem estática.
- **Busca Rápida (`Ctrl+K`):** Acesso imediato a módulos e alunos (para Admin e Professor) a partir da `Sidebar` ou `MobileHeader`.
- **Central de Notificações Multiperfil (`NotificationsDrawer`):**
  - **Aluno** recebe notificações e envia mensagens para **Professor** ou **Administração**.
  - **Professor** recebe notificações e envia mensagens para **Aluno** ou **Administração**.
  - **Administrador** recebe notificações e envia mensagens para **Aluno** ou **Professor**.
  - Inclui aba **Mural Geral** com os comunicados fixados e recentes da academia.

### 👤 Perfil Administrador (Admin)
- **Central Operacional (`DashboardPage`):** Filtro de período (`Hoje`, `7 dias`, `Mês atual`, `Ano`), faixa de pendências acionáveis (cadastros aguardando aprovação), KPIs prioritários, atalhos operacionais, mural de comunicados com disparo multicanal (Mural, E-mail e WhatsApp) e aniversariantes do mês.
- **Alunos & Turmas:** Cadastro completo (Kids/Adulto), filtros avançados, ações em lote, importação/exportação CSV/Excel, redefinição de senha e histórico de graduações com cálculo de **Tempo na Faixa**.
- **Graduações & Diplomas:** Promoção individual (via `PromoteStudentUseCase` com validação IBJJF) e emissão de diplomas oficiais da Distrito61 BJJ em PDF/ZIP com template customizável e assinaturas digitais.
- **Financeiro (`Mensalidades & Pix`):** Controle de mensalidades, baixas rápidas, importação/exportação CSV, geração de QR Code Pix (`PublicPixPage`), cobrança em lote (E-mail/WhatsApp) e gestão de **Campanhas & Vendas**.
- **Chamada & Frequência:** Relatório de assiduidade por período, turma e aula, com envio de alertas para o portal e WhatsApp.
- **Equipe & Professores:** Gestão unificada de professores (com registro CBJJ e assinatura digital) e administradores.
- **Horários & Unidades:** Grade semanal de aulas, turmas e localização oficial do tatame (SGAS II, Quadra 615 — Asa Sul, Brasília - DF).

### 🎓 Perfil Professor (Teacher)
- **Central do Tatame:** Visão operacional de alunos, pendências de aprovação, aniversariantes e comunicados.
- **Alunos, Chamada & Currículo:** Consulta de alunos, relatório de frequência e gestão/validação de técnicas.
- **Notificações:** Recebimento e envio de notificações para alunos e administração.

### 🥋 Perfil Aluno (Student)
- **Minha Central (`MyJourneyPage`):** Progresso mensal, sequência de treinos (*streak*), tempo de prática, linha do tempo de graduações com permanência na faixa, conquistas, notificações individuais e mural da academia.
- **Minha Frequência (`MyAttendancePage`):** Check-in em tempo real nas aulas abertas, check-in externo e histórico de presenças.
- **Currículo de Técnicas & Regras IBJJF:** Consulta à biblioteca técnica por categoria/classificação, sugestão de novas posições e calculadora/regras IBJJF.
- **Meu Perfil:** Dados cadastrais, endereço, segurança e alteração de senha.

### 📱 Recursos PWA
- **Instalação Facilitada:** Suporte para Desktop, Android e guia instrutivo para iOS.
- **Suporte Offline:** Service Worker via `vite-plugin-pwa` e página offline customizada (`public/offline.html`).

---

## 🛠️ Tecnologias Utilizadas

- **Frontend Core:** React 19 + TypeScript 6
- **Build & PWA:** Vite 8 + `vite-plugin-pwa`
- **Estilização & Design System:** Tailwind CSS 3.4 + primitivos padronizados em `src/presentation/components/ui/`
- **Backend / BaaS:** Supabase (PostgreSQL, Auth, Storage, RLS e Edge Functions em Deno)
- **PDF & Arquivos:** `jsPDF` + `JSZip` + `qrcode`
- **Testes:** Vitest (unitários) + Playwright (E2E)
- **Infraestrutura:** Docker (multi-stage com Nginx) e GitHub Actions

---

## 📦 Como Executar o Projeto

### 1. Frontend Local (Desenvolvimento)
1. Instale as dependências:
   ```bash
   npm install
   ```
2. Configure o arquivo `.env` na raiz com as credenciais do Supabase:
   ```env
   VITE_SUPABASE_URL=https://seu-projeto.supabase.co
   VITE_SUPABASE_ANON_KEY=sua-chave-anonima-aqui
   ```
3. Inicie o servidor de desenvolvimento:
   ```bash
   npm run dev
   ```
4. Scripts de qualidade e validação:
   ```bash
   npm run lint       # ESLint
   npm run typecheck  # TypeScript (tsc --noEmit)
   npm test           # Testes unitários (Vitest)
   npm run build      # Build de produção (tsc -b && vite build)
   npm run test:e2e   # Testes E2E (Playwright)
   ```

### 2. Backend Local (Supabase CLI)
Com o Docker em execução:
```powershell
.\supabase.exe start      # Inicia serviços locais do Supabase
.\supabase.exe status     # Verifica status e credenciais locais
.\supabase.exe db reset   # Reaplica todas as migrations de supabase/migrations/
.\supabase.exe stop       # Para os containers locais
```

#### Migrações SQL (`supabase/migrations/`)
- `00_esquema_inicial.sql` a `16_adicionar_campo_peso_alunos.sql`: Esquema base, professores, graduações, administradores, turmas, frequências, currículo, templates de diploma, logs de e-mail e peso.
- `17_validacao_tecnicas_e_notificacoes.sql`: Fluxo de validação de técnicas e tabela `notificacoes`.
- `18_modulo_graduacoes_audit_e_elegibilidade.sql`: Auditoria e elegibilidade de graduações.
- `19_preparacao_auth_uid.sql`: Preparação para `auth_user_id`.
- `20_whatsapp_comunicacao_e_logs.sql`: Logs e comunicação WhatsApp.
- `21_campanhas_vendas.sql`: Módulo de campanhas e pedidos.
- `22_notificacoes_multiperfil.sql`: Suporte a notificações multiperfil (`student`, `teacher`, `admin`), remetente e índices dedicados.

### 3. Docker (Produção / Homologação)
```bash
docker compose up -d --build
```
Acesse em [http://localhost:8080](http://localhost:8080). Para encerrar: `docker compose down`.

---

## 🔄 Fluxo de Branches & CI/CD

As automações em `.github/workflows/` seguem o fluxo:

1. **Integração Contínua ([ci.yml](file:///.github/workflows/ci.yml)):**
   - Disparado em `pull_request` para **`main`**.
   - O job `enforce-source-branch` bloqueia (falha o check) qualquer Pull Request para `main` que **não seja originado da branch `develop`**.
   - O job `validate` executa `npm run lint`, `npm run typecheck`, `npm test` e `npm run build`.
2. **Deploy Unificado ([deploy-hostgator.yaml](file:///.github/workflows/deploy-hostgator.yaml)):**
   - Disparado em `push` na branch **`main`**.
   - Executa validação completa, build de produção e deploy via FTP para a HostGator (`FTP_HOST`, `FTP_USER`, `FTP_PASS`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`).

---

## 📂 Estrutura de Pastas

```text
SFBJJ/
├── .agents/                # Contexto de sessão e skills do workspace
├── .github/workflows/      # Pipelines de CI (develop -> main) e Deploy HostGator
├── docs/adr/               # Architectural Decision Records (ADRs)
├── public/                 # Ícones PWA, favicon, offline.html e endpoint PHP de fallback
├── src/
│   ├── application/        # Contexts, Hooks, Services e UseCases
│   ├── assets/             # Logos oficiais Distrito61 BJJ (dark, light, mark) e imagens
│   ├── constants/          # Constantes de negócio, regras IBJJF e links sociais
│   ├── domain/             # Modelos de domínio, contratos de repositório e GraduationRulesEngine
│   ├── infrastructure/     # Cliente Supabase, cache e repositórios concretos
│   ├── presentation/       # Componentes UI, layouts, navegação e páginas
│   └── utils/              # Formatadores, calculadora IBJJF, Pix e builders WhatsApp
├── supabase/               # Edge Functions (Deno) e Migrations SQL (00 a 22)
├── Dockerfile              # Build multi-stage com Nginx
└── docker-compose.yml      # Orquestração local do container
```

---

## 📜 Licença

Este projeto está sob a licença [MIT](LICENSE).
