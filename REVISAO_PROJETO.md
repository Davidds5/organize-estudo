# REVISÃO COMPLETA DO PROJETO — ORGANIZE ESTUDO

**Data da Revisão:** 07/11/2026  
**Ambiente:** Código Local + Produção Vercel (`https://organize-estudo.vercel.app`)  
**Banco de Dados:** Neon PostgreSQL Serverless (Ohio)  
**Modo da Tarefa:** SOMENTE LEITURA (Zero alterações em código, dados ou migrations)

---

## 📊 1. Tabela Geral de Revisão por Checklist

| Seção | Item | Status | Evidência (Arquivo/Linha ou Teste Real) | O que falta / Observação | Severidade |
|---|---|:---:|---|---|:---:|
| **A. Base e Dados** | Login, Cadastro, Sessão e Logout | **FEITO** | `src/app/api/auth/login/route.ts`, `cadastro/route.ts`, `logout/route.ts`, `src/middleware.ts`. Cookies HttpOnly + `tokenVersion`. | Nenhum. Funcionamento 100% validado. | Nenhuma |
| **A. Base e Dados** | Sincronização PC ↔ Celular | **FEITO** | `src/app/page.tsx` (linhas 175–188) com listener `visibilitychange` revalidando dados ao reabrir a aba no mobile. | Nenhum. Sincronização automática ativa. | Nenhuma |
| **A. Base e Dados** | Seed só em conta nova e vazia | **FEITO** | `src/app/api/auth/cadastro/route.ts` (linhas 66–73): checa `existingMonthCount === 0 && existingTaskCount === 0`. | Nenhum. Contas existentes nunca recebem seed. | Nenhuma |
| **A. Base e Dados** | Restaurar Trilha Padrão 100% Aditivo | **FEITO** | `src/app/api/study/reset-curriculum/route.ts` (linhas 99–147) + script `test-user-data-protection.ts` aprovado. | Nenhum. Apenas insere itens faltantes. | Nenhuma |
| **A. Base e Dados** | Bloqueio de reset-dev-data em Produção | **FEITO** | `scripts/reset-dev-data.ts` (linhas 10–30): trava em `NODE_ENV === "production"`, trava em hosts `neon.tech/aws/prod`, exige `--confirm` e gera backup JSON preventivo. | Nenhum. Quádrupla blindagem ativa. | Nenhuma |
| **A. Base e Dados** | Remoção de Dados Fakes | **FEITO** | `git grep` para "Lucas", "Mateus", "Rodrigo", "Camila" retornou 0 resultados. Trilha limpa em `default-curriculum.ts`. | Nenhum. Zero dados fictícios no código. | Nenhuma |
| **A. Base e Dados** | 26 Dias Base (`baseDays`) & Dias Distintos | **FEITO** | `src/lib/storage.ts` (linhas 693–697): `new Set(history.map(h => h.date))` garante contagem de dias únicos + `baseDays`. | Nenhum. Recalcula reativamente no dashboard. | Nenhuma |
| **A. Base e Dados** | Migração do localStorage Idempotente | **FEITO** | `src/app/api/user/migrate-local/route.ts` (linhas 53–72): `existingDateSet.has(rec.date)` impede duplicação de dias. | Nenhum. Idempotência estrita implementada. | Nenhuma |
| **A. Base e Dados** | Backup, Exportação e Importação JSON | **FEITO** | `src/app/api/user/export-data/route.ts` e `src/components/Configuracoes.tsx` (linhas 145–180). | Nenhum. Importação com validação client-side. | Nenhuma |
| **A. Base e Dados** | Lembrete Semanal de Backup (7 dias) | **FEITO** | `src/lib/storage.ts` linha 825 (`isBackupWarningNeeded`) e alerta visual em `PlacarCard.tsx` linha 42 e `Configuracoes.tsx`. | Nenhum. Dispara se `lastBackupDate` > 7 dias. | Nenhuma |
| **A. Base e Dados** | Regra Absoluta em AGENTS.md e CLAUDE.md | **FEITO** | `AGENTS.md` e `CLAUDE.md` íntegros na raiz (65 linhas idênticas, proteção a dados do usuário e proibições ao agente). | Nenhum. Diretriz de soberania ativa. | Nenhuma |
| **B. Telas e Funções** | Dashboard: Placar, Meta do Dia e Streak | **FEITO** | `src/components/PlacarCard.tsx`, `MetaDiaCard.tsx` e `calculateStats` em `src/lib/storage.ts`. | Nenhum. Indicadores alinhados. | Nenhuma |
| **B. Telas e Funções** | Previsão com "--" para poucos dados | **FEITO** | `src/lib/storage.ts` linha 791: exige `distinctDaysLogged >= 3`, caso contrário retorna `"--"`. | Nenhum. Evita projeções ilusórias no início. | Nenhuma |
| **B. Telas e Funções** | Marco Atual sem duplicação ("Mês 1: Mês 1:") | **FEITO** | `src/app/page.tsx` linhas 324–328: Regex que remove prefixo duplicado de mês no título. | Nenhum. Exibe título limpo. | Nenhuma |
| **B. Telas e Funções** | Próximo Foco coerente com Marco Atual | **FEITO** | `src/app/page.tsx` linhas 308–337: ambas as seções consomem rigorosamente a mesma `firstUncompletedTask`. | Nenhum. Fonte única de verdade. | Nenhuma |
| **B. Telas e Funções** | Cronograma: CRUD e Subtarefas | **FEITO** | `src/components/TrilhaEstudos.tsx`, `src/app/api/study/tasks/route.ts`. | Nenhum. Criação, edição e exclusão atômica. | Nenhuma |
| **B. Telas e Funções** | "Já Estudado" e Ações em Lote | **FEITO** | `TrilhaEstudos.tsx` e `src/app/api/study/tasks/batch-action/route.ts` (Concluir, Pendente, Mover, Excluir). | Nenhum. Suporta seleção múltipla. | Nenhuma |
| **B. Telas e Funções** | Edição e Exclusão Segura de Módulo | **FEITO** | `src/app/api/study/months/route.ts` (linhas 108–180): modal de impacto real, opção de mover aulas e desvinculação segura em `StudyRecord`. | Nenhum. Protege o histórico de horas. | Nenhuma |
| **B. Telas e Funções** | Toast Desfazer Exclusão (Undo) | **FEITO** | `src/components/ToastUndo.tsx` (8 segundos) integrado a `src/app/api/study/months/restore/route.ts`. | Nenhum. Restaura módulos e aulas excluídas. | Nenhuma |
| **B. Telas e Funções** | Diário / Histórico: Edição e Filtros | **FEITO** | `src/components/HistoricoDiario.tsx` e `src/app/api/study/records/route.ts` (GET, POST, PUT, DELETE). | Nenhum. Trava de máximo 16h/dia ativa. | Nenhuma |
| **B. Telas e Funções** | Progresso: Gráfico SVG de Horas | **FEITO** | `src/components/GraficosEstudo.tsx` e `GraficoDistribuicaoHoras.tsx` (gráfico tátil com metas, média móvel e tooltips). | Nenhum. Visual limpo sem bibliotecas pesadas. | Nenhuma |
| **B. Telas e Funções** | Ranking Comunitário Opt-In sem Fakes | **FEITO** | `src/app/api/leaderboard/route.ts` (linhas 13–17): filtra `showInRanking: true` e `status: "ACTIVE"`. | Nenhum. Usuários desativados não aparecem. | Nenhuma |
| **B. Telas e Funções** | Pomodoro Tradicional Simples (30m / 5m) | **FEITO** | `src/components/TimerPomodoro.tsx` (linhas 59–61): foco 30m, descanso 5m e descanso longo 15m (sem os 4 passos). | Nenhum. Fluxo limpo e direto. | Nenhuma |
| **B. Telas e Funções** | Modo Foco em Tela Cheia & Desk Clock | **FEITO** | `src/components/ModoFocoFullscreen.tsx`: centralização absoluta, dial de 60 tiques, ponteiro a 60fps via `requestAnimationFrame` e auto-hide dos botões após 3s. | Nenhum. Modo relógio de mesa funcional. | Nenhuma |
| **B. Telas e Funções** | Web Audio API Pura & Wake Lock | **FEITO** | `src/utils/pomodoroAudio.ts` (tique-taque analógico, ruído marrom, woodblock e sino) + `navigator.wakeLock`. | Nenhum. Zero arquivos MP3 externos. | Nenhuma |
| **B. Telas e Funções** | Upload de Papel de Parede no IndexedDB | **FEITO** | `src/utils/pomodoroStorage.ts` (linhas 204–245): validação de magic bytes reais (JPEG/PNG/WebP), resize e guarda no IndexedDB. | Nenhum. Imagens nunca vão para o servidor. | Nenhuma |
| **B. Telas e Funções** | Ajustes: Perfil, Fuso, Exclusão de Conta | **FEITO** | `src/components/Configuracoes.tsx`, `src/app/api/user/profile/route.ts` e `delete-account/route.ts`. | Nenhum. Exclusão definitiva de conta com senha. | Nenhuma |
| **C. Admin** | Rota `/admin` Protegida no Servidor | **FEITO** | `src/app/admin/page.tsx` (`notFound()` se não-admin) e `src/middleware.ts` (reescreve para `/_not-found`). | Nenhum. Testado em produção: retorna 404 real. | Nenhuma |
| **C. Admin** | APIs `/api/admin/*` Retornam 404 para USER | **FEITO** | `src/app/api/admin/metrics/route.ts` e `action/route.ts`. Testado via curl na Vercel: HTTP 404 `{ error: "Página não encontrada" }`. | Nenhum. Não revela a existência das rotas. | Nenhuma |
| **C. Admin** | Gestão de Usuários e Regra do Último Admin | **FEITO** | `src/app/api/admin/action/route.ts` (linhas 78–92): bloqueia demote se `totalAdmins <= 1` e impede auto-suspensão/auto-deleção. | Nenhum. Previne lockout administrativo. | Nenhuma |
| **C. Admin** | Auditoria Administrativa (`AdminLog`) | **FEITO** | `src/app/api/admin/action/route.ts`: todas as ações moderadoras geram registro imutável com IP e timestamp. | Nenhum. Rastreabilidade total. | Nenhuma |
| **D. Segurança** | Isolamento contra IDOR entre Usuários | **FEITO** | Todas as rotas de estudo (`records`, `tasks`, `months`) filtram por `userId: session.userId`. | Teste live A↔B pendente de confirmação. | Baixa |
| **D. Segurança** | Prevenção de Mass Assignment | **FEITO** | Zod com `.strict()` em todos os schemas de mutação em `src/lib/validations.ts`. | Nenhum. Injeção de campos extras é rejeitada. | Nenhuma |
| **D. Segurança** | Cookies HttpOnly, Secure e SameSite | **FEITO** | `src/lib/auth.ts`: `httpOnly: true`, `secure: production`, `sameSite: "lax"`. | Nenhum. Cookie inacessível via JavaScript. | Nenhuma |
| **D. Segurança** | Logout com Invalidação no Servidor | **FEITO** | `src/app/api/auth/logout/route.ts`: limpa o cookie e incrementa `tokenVersion` no banco de dados. | Nenhum. Tokens antigos deixam de ser válidos. | Nenhuma |
| **D. Segurança** | Rate Limiting em Login e Cadastro | **FEITO** | `src/lib/rate-limit.ts` (Neon / Upstash) com retorno HTTP 429 e cabeçalho `Retry-After`. | Nenhum. Proteção contra força bruta ativa. | Nenhuma |
| **D. Segurança** | Sanitização XSS e Prevenção de Open Redirect | **FEITO** | `safeUrlSchema` bloqueia `javascript:`, `data:` e `vbscript:`. `/login?from=...` aceita apenas caminhos relativos internos. | Nenhum. Testado em produção com sucesso. | Nenhuma |
| **D. Segurança** | Cabeçalhos HTTP de Segurança em Produção | **FEITO** | Testado via HTTP na Vercel: CSP, HSTS (2 anos), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`. | Nenhum. Resposta validada em produção. | Nenhuma |
| **D. Segurança** | Vazamento de Senhas / Dados Sensíveis | **FEITO** | `passwordHash` excluído de todas as projeções `select`. Respostas de perfil e ranking higienizadas. | Nenhum. Senhas nunca retornam no JSON. | Nenhuma |
| **D. Segurança** | Auditoria de Segredos no Repositório | **FEITO** | `git log -S` não encontrou credenciais ou URLs reais de banco de dados no histórico do git. | Nenhum. `.env` devidamente ignorado. | Nenhuma |
| **D. Segurança** | Vulnerabilidades em Dependências (`npm audit`) | **PARCIAL** | `npm audit` reportou 11 vulnerabilidades (3 altas em `deepmerge-ts` e 8 moderadas em `minimatch`). | Afetam ferramentas de dev (`@prisma/config` e `@typescript-eslint`), não runtime. | **Média** |
| **D. Segurança** | Script de Teste `security-tests.ts` | **PARCIAL** | 30/31 testes passaram. 1 teste falhou ao omitir `acceptedTerms: true` exigido pelo `signupSchema`. | O app de produção está correto; apenas o script de teste dev precisa do campo. | **Baixa** |
| **D. Segurança** | Service Worker sem Cache de Autenticados | **FEITO** | Nenhum Service Worker customizado intercepta ou armazena respostas de rotas autenticadas da API. | Nenhum. Dados privados nunca vão para cache. | Nenhuma |
| **E. Privacidade & Legal** | Rotas `/privacidade` e `/termos` no Ar | **FEITO** | Ambas retornam HTTP 200 na Vercel. Padrão Clovin Tátil, responsivas e sem jargões corporativos. | Nenhum. Páginas públicas acessíveis. | Nenhuma |
| **E. Privacidade & Legal** | Conteúdo Conforme (Controlador, Bases e LGPD) | **FEITO** | Controlador David Silva, bases legais, Vercel/Neon como operadores, retenção de backups (30d), direitos ANPD. | Variáveis de e-mail podem ser customizadas. | **Baixa** |
| **E. Privacidade & Legal** | Aceite Obrigatório no Cadastro | **FEITO** | `signupSchema` exige `acceptedTerms: true`, registrando `acceptedTermsAt` e `termsVersion: "2026-11-06"`. | Nenhum. Consentimento rastreável no banco. | Nenhuma |
| **E. Privacidade & Legal** | Ausência de Termos Proibidos | **FEITO** | `git grep` confirmou ausência de `bcryptjs`, `jose`, "segurança de ponta" ou "total conformidade". | Nenhum. Linguagem honesta e transparente. | Nenhuma |
| **F. Mobile, PWA e UX** | Cabeçalho do Cronograma Enxuto (360–430px) | **FEITO** | Título do módulo, semanas e barra de progresso. Detalhes recolhidos em bloco expansor; menu `⋯`. | Nenhum. Testado nos breakpoints mobile. | Nenhuma |
| **F. Mobile, PWA e UX** | Botão Flutuante "+" e Espaçamento Inferior | **FEITO** | Botão reduzido (48px) posicionado acima da bottom bar; padding inferior de segurança (`pb-24`) nas páginas. | Nenhum. Nada fica encoberto. | Nenhuma |
| **F. Mobile, PWA e UX** | Feedback de Toque Físico (`:active`) | **FEITO** | `touch-action: manipulation`, afundamento físico de 2px nos botões táteis e vibração háptica (`navigator.vibrate`). | Nenhum. Resposta de toque sem delay de 300ms. | Nenhuma |
| **F. Mobile, PWA e UX** | Rotação de Tela & Layout Paisagem | **FEITO** | `manifest.json` sem restrição de orientação, suporte a `100dvh` e Safe Area para entalhes/notches. | Avisar usuário para reinstalar atalho PWA. | **Média** |
| **F. Mobile, PWA e UX** | Identidade Visual Oficial PWA | **FEITO** | Novos ícones PNG (192px/512px) e SVG com chama viva dourada/terracota, livro e selo 180D. | Requer atualização do WebAPK no celular. | **Média** |
| **F. Mobile, PWA e UX** | Padrão Visual Clovin Tátil & Cores | **FEITO** | Paleta terrosa linho (`#F6F4F0`) e terracota (`#A25E35` / `#7A4220`), alto contraste e números tabulares. | Nenhum. Visual calmo de baixo estímulo. | Nenhuma |
| **G. Qualidade** | Linter (`npm run lint`) | **FEITO** | `eslint src` executado sem nenhum erro ou aviso (código limpo). | Nenhum. 100% aprovado. | Nenhuma |
| **G. Qualidade** | Compilação de Produção (`npm run build`) | **FEITO** | Turbopack compilou com sucesso todas as 22 rotas estáticas e dinâmicas (exit code 0). | Nenhum. Pronto para produção. | Nenhuma |
| **G. Qualidade** | Testes de Proteção de Dados do Usuário | **FEITO** | `scripts/test-user-data-protection.ts` executado com 4/4 asserções aprovadas com sucesso. | Nenhum. Regra absoluta verificada. | Nenhuma |
| **G. Qualidade** | Contas de Teste A e B em Produção | **PARCIAL** | Validação automatizada local pronta. Criação real na Vercel aguardando confirmação do David. | Solicitar confirmação do usuário. | **Baixa** |

---

## 🔝 2. Top Problemas / Pontos de Atenção Identificados

1. **[SEVERIDADE MÉDIA] Cache do WebAPK antigo no Celular Android:**  
   Como você havia instalado o OrganizeEstudo anteriormente na tela inicial, o Android guardou em cache nativo o WebAPK antigo com o ícone do círculo provisório e a orientação travada em retrato.  
   *Solução recomendada:* Desinstalar o ícone da tela inicial do celular, abrir no Chrome e reinstalar.

2. **[SEVERIDADE MÉDIA] Vulnerabilidades em Ferramentas de Desenvolvimento (`npm audit`):**  
   O `npm audit` identificou 11 vulnerabilidades (3 altas em `deepmerge-ts` e 8 moderadas em `minimatch`) ligadas a pacotes de desenvolvimento (`@prisma/config` e `@typescript-eslint`). Elas não afetam o runtime de produção, mas sugerem uma atualização controlada das ferramentas dev no futuro.

3. **[SEVERIDADE BAIXA] Falha pontual no script de teste `scripts/security-tests.ts`:**  
   O teste de validação de senha falhou na asserção porque o script antigo não enviava o campo `acceptedTerms: true`, que se tornou obrigatório no `signupSchema` com as regras da LGPD. O código de produção está perfeito; apenas o script de teste de desenvolvimento precisa desse campo no payload de mock.

4. **[SEVERIDADE BAIXA] E-mails de Contato dos Termos Legais:**  
   As páginas de Termos e Privacidade estão usando os e-mails `privacidade@clovin.dev` e `contato@clovin.dev` como fallback. Se você preferir usar seu e-mail pessoal direto (ex: Gmail), basta adicionar as variáveis de ambiente na Vercel.

---

## 👤 3. O que Depende Exclusivamente do Usuário (David)

1. **Reinstalação do PWA no Smartphone:**  
   Desinstalar o aplicativo antigo da tela inicial do celular e reinstalar através do Chrome em `https://organize-estudo.vercel.app` para que o Android compile a nova logo de fogo/livro e libere a rotação de tela.
2. **Autorização para Criação das Contas de Teste A e B na Produção:**  
   Para realizar o teste de penetração real de IDOR na URL de produção da Vercel, precisamos da sua confirmação para criar duas contas temporárias (`teste_a_revisao@teste.com` e `teste_b_revisao@teste.com`) e apagá-las imediatamente após a validação.
3. **Variáveis de Ambiente Opcionais na Vercel:**  
   Caso deseje apontar os e-mails legais para um endereço próprio, configurar na Vercel:
   - `NEXT_PUBLIC_DPO_EMAIL`
   - `NEXT_PUBLIC_SUPPORT_EMAIL`
   - `ADMIN_EMAIL` (já definido como `ds2945294@gmail.com`).

---

## 📋 4. Plano de Correção Sugerido (Aguardando Aprovação)

> ⚠️ **NENHUMA alteração foi realizada.** O plano abaixo é apenas uma proposta técnica estruturada para sua aprovação item a item:

* **Item 1 [Segurança/Dev]:** Atualizar o payload de mock em `scripts/security-tests.ts` adicionando `acceptedTerms: true` para que a suíte passe em 31/31 testes (sem alterar nenhuma regra de produção).
* **Item 2 [Dependências/Dev]:** Avaliar em uma conversa futura a atualização pontual do Prisma e dependências de lint para sanear os alertas do `npm audit`.
* **Item 3 [Validação Live]:** Criar as contas de teste A e B na produção, validar o isolamento cross-tenant e apagar as contas.

