# OrganizeEstudo — Plataforma Web de Planejamento e Rotina de Estudos

> **Problema:** estudantes autodidatas e universitários abandonam cronogramas em planilhas por falta de acompanhamento visual de constância, timer integrado e organização mobile-first.
>
> **Solução:** aplicação web Full Stack multi-usuário (PWA) em produção para planejamento de metas, controle de horas estudadas, cronograma semanal, Pomodoro em tela cheia e histórico de evolução.

- **Aplicação em produção (inclui botão "Explorar Conta Demo" em 1 clique sem cadastro):** https://organize-estudo.vercel.app

---

## Stack & Arquitetura

- **Frontend:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS, PWA
- **Backend:** Node.js (Next.js Route Handlers), Prisma ORM, PostgreSQL (Neon), Zod
- **Segurança & Performance:** Autenticação com `jose` (JWT) + `bcryptjs`, rate limiting com Upstash Redis
- **Infra & CI:** Vercel + GitHub Actions (`lint` e `tsc --noEmit`)

---

## Funcionalidades Principais

- **Painel multi-usuário autenticado:** cada estudante acompanha seus próprios módulos, metas diárias e progresso real.
- **Modo Foco / Pomodoro:** timer dedicado para sessões de estudo sem distração com persistência automática.
- **Navegação responsiva:** barra inferior no mobile e sidebar colapsável no desktop.
- **Backup e exportação:** salvaguarda dos registros de estudo diretamente pela interface.

---

## Decisões Técnicas

1. **Validação estrita de entrada com Zod:** todas as rotas de API validam payloads antes de persistir no PostgreSQL via Prisma.
2. **Isolamento por usuário autenticado:** consultas filtradas pelo `userId` da sessão JWT no servidor, evitando exposição de dados entre contas.
3. **Proteção contra abuso em rotas sensíveis:** rate limiting distribuído com Upstash Redis nas rotas de autenticação.

---

## Como Rodar Localmente

```bash
# 1. Clone e instale as dependências
git clone https://github.com/Davidds5/organize-estudo.git
cd organize-estudo
npm install

# 2. Configure as variáveis de ambiente
cp .env.example .env

# 3. Banco de dados e servidor local
npx prisma generate
npx prisma migrate deploy
npm run dev
```

Acesse `http://localhost:3000`.
