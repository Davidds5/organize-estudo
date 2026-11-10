# 📌 PENDENCIAS.md — Congelamento do Projeto (Backlog Futuro)

Este documento registra formalmente todos os tópicos, sugestões, melhorias e itens de arquitetura que foram **congelados** no encerramento do ciclo de desenvolvimento em 10/11/2026.

> ⚠️ **ATENÇÃO (AGENTS.md):** Nenhum dos itens listados abaixo deve ser executado ou publicado sem solicitação e autorização prévia e explícita do David.

---

## 1. 🏆 Ranking Público & Comunidade
- **Opt-in / Decisão de Participação do Usuário:** Decisão final do David sobre ativar ou desativar o campo `showInRanking` na conta dele.
- **Visualização de Estatísticas da Turma:** Expansão de filtros por mês/categoria no ranking público (`/ranking`).
- **Cards de Perfil Público:** Exibição de bio, links do canal Clovin DEV e badges de conquista para alunos voluntários.
- **Hardening de Privacidade:** Revisão de periodicidade de revalidação de opt-in conforme LGPD.

---

## 2. 📖 Tutorial & Onboarding
- **Versão Guiada Interativa (Tour guiado):** Passo a passo apontando elementos na tela (com overlays de foco tipo driver.js).
- **Vídeo Rápido Embarcado:** Player de vídeo ou GIF curto de 30s mostrando o fluxo no celular.
- **Seção de FAQ em Ajustes:** Perguntas frequentes sobre o cálculo de horas, sincronização offline e atalhos de teclado.

---

## 3. 📅 Agenda de Estudos (v2)
- **Recorrência de Atividades:** Possibilidade de programar metas que se repetem semanalmente (ex: "Toda terça: Revisão de Algoritmos").
- **Vinculação Bidirecional Avançada:** Sincronização automática entre o status do `PlanItem` e as subtasks do cronograma quando houver mais de uma meta associada à mesma aula.
- **Exportação para Google Calendar / iCal:** Geração de arquivo `.ics` com o cronograma planejado da semana.

---

## 4. 🗄️ Infraestrutura de Banco & Testes no Neon
- **Branch de Desenvolvimento no Neon:** Manutenção do branch `dev` (`ep-dark-sun-bd2zxqmh`) para rodar suítes de testes automatizados e migrações experimentais sem jamais apontar para o host de produção (`ep-frosty-grass-bdhlsqpb`).
- **Automação de CI/CD para Branching:** Script de criação e destruição sob demanda de branches efêmeros do Neon por Pull Request (workflow do GitHub Actions).
- **Monitoramento de Conexões Pooler:** Acompanhamento do consumo de conexões simultâneas via PgBouncer no plano do Neon.

---

## 5. 📐 Baseline do Prisma & Migrations
- **Baseline Formal (`prisma migrate resolve`):** Como o banco em produção foi estruturado com scripts SQL aditivos e possui histórico híbrido, formalizar a baseline inicial no diretório versionado `prisma/migrations` quando o Prisma Migrate for ativado como orquestrador exclusivo.
- **Auditoria de Drift Contínua:** Adicionar verificação periódica de `prisma migrate diff` no pipeline de build.

---

## 6. 🔒 Auditoria de Segurança & Integridade
- **Logs Administrativos (`admin_logs`):** Criar gatilhos/middlewares para registrar no banco toda alteração realizada em perfis administrativos.
- **Rotação de Segredo JWT:** Política de expiração e rotação periódica da chave `JWT_SECRET`.
- **Validação de Rate Limits em Redis/Upstash:** Para escala com múltiplos contêineres na Vercel (caso a memória em processo seja insuficiente no futuro).

---

## 7. 📊 Tabela `plan_items` & Otimizações de Consulta
- **Índices Adicionais:** Avaliar necessidade de índice composto por status e data (`status, date`) se a tabela de metas ultrapassar dezenas de milhares de registros.
- **Limpeza Automática de Metas Antigas:** Rotina de arquivamento para metas com mais de 365 dias (opcional, sob consentimento).

---

*Documento congelado em 10/11/2026. Nenhuma alteração ativa pendente.*

