# 🛡️ Relatório de Auditoria de Segurança Completa — OrganizeEstudo

**Aplicação:** OrganizeEstudo (Next.js 16 + Prisma + Neon PostgreSQL + Vercel)  
**Data:** 05/11/2026 (Rodada 2 — Verificação Real de Integração)  
**Auditor:** Especialista em Segurança Ofensiva & Defensiva (AppSec / DevSecOps)  
**Metodologia:** OWASP Top 10 (2021/2025), ASVS 4.0, CWE Top 25, Análise Estática (SAST), Revisão Manual Linha por Linha e Testes de Integração com Requisições HTTP Reais contra Servidor de Produção (`next start`).

---

## 1. Mapeamento da Superfície de Ataque

### Rotas e Endpoints Auditados
| Endpoint | Métodos | Autenticação | Autorização | Proteções Implementadas |
|---|---|---|---|---|
| `/` | `GET` | Opcional | USER/ADMIN | Renderiza SPA; dados autenticados via API |
| `/login` | `GET` | Pública | Todas | Sanitização contra Open Redirect no parâmetro `from` |
| `/cadastro` | `GET` | Pública | Todas | Redireciona para `/` se logado |
| `/privacidade` | `GET` | Pública | Todas | Estática |
| `/admin` | `GET` | Obrigatória | ADMIN | Middleware 404 + Server Component `notFound()` |
| `/api/auth/login` | `POST` | Pública | N/A | Rate limit distribuído IP (20/min) + Conta (5/min), timing attack dummy hash, Retry-After |
| `/api/auth/cadastro` | `POST` | Pública | N/A | Rate limit distribuído IP (5/min), Zod `.strict()`, senha >= 10 chars, max 72 bytes |
| `/api/auth/logout` | `POST` | Pública | N/A | Invalidação server-side via incremento de `tokenVersion` no banco e remoção de cookie |
| `/api/auth/forgot-password` | `POST` | Pública | N/A | Rate limit por IP e e-mail, timing equalizado, token seguro 32 bytes (SHA-256 no banco) |
| `/api/auth/reset-password` | `POST` | Pública | N/A | Uso único, expiração de 1h, invalidação de sessões anteriores (`tokenVersion++`) |
| `/api/auth/me` | `GET` | Obrigatória | USER/ADMIN | Token JWT HS256 com verificação de `tokenVersion` no banco |
| `/api/leaderboard` | `GET` | Pública/Sessão | Todas | Apenas `showInRanking: true` e `status: ACTIVE` |
| `/api/study/records` | `GET, POST, PUT, DELETE`| Obrigatória | USER | Filtro `userId` da sessão, rate limit distribuído 60/min, teto 16h/dia, CSRF Origin guard |
| `/api/study/tasks` | `GET, POST, PUT, DELETE`| Obrigatória | USER | Filtro `userId`, safeUrlSchema, rate limit distribuído 60/min |
| `/api/study/tasks/reorder` | `POST` | Obrigatória | USER | Filtro `userId`, limite array máx 200 itens, rate limit distribuído 30/min |
| `/api/study/months` | `GET, PUT` | Obrigatória | USER | Filtro `userId` da sessão |
| `/api/user/profile` | `PATCH` | Obrigatória | USER | Zod `.strict()` (anti-mass-assignment), rate limit 30/min |
| `/api/user/delete-account`| `DELETE` | Obrigatória | USER | Senha estritamente obrigatória, bcrypt, trava último admin, rate limit |
| `/api/user/export-data` | `GET` | Obrigatória | USER | Filtro `userId` da sessão, exportação segura JSON |
| `/api/user/migrate-local`| `POST` | Obrigatória | USER | Transação atômica, array bounds, safeUrlSchema, rate limit distribuído |
| `/api/admin/metrics` | `GET` | Obrigatória | ADMIN | 404 se não-admin, métricas agregadas sem vazar hashes |
| `/api/admin/action` | `POST` | Obrigatória | ADMIN | 404 se não-admin, AdminLog com IP, bloqueio auto-suspensão e último admin |

---

## 2. Matriz de Achados e Status Consolidado

| ID | Vulnerabilidade / Requisito | Severidade | Arquivo(s) Afetado(s) | Status |
|---|---|---|---|---|
| **SEC-01** | Bypassing de Senha na Exclusão de Conta | **CRÍTICA** | `src/app/api/user/delete-account/route.ts` | ✅ **Corrigido e Provado** |
| **SEC-02** | Segredo JWT com Fallback Hardcoded em Produção | **ALTA** | `src/lib/auth.ts`, `src/middleware.ts` | ✅ **Corrigido e Provado** |
| **SEC-03** | Stored XSS via Esquema de URL `javascript:` em Links de Aulas | **ALTA** | `src/lib/validations.ts`, `TrilhaEstudos.tsx` | ✅ **Corrigido e Provado** |
| **SEC-04** | CSP Level 3 com Nonce e Cabeçalhos de Segurança HTTP | **ALTA** | `src/middleware.ts`, `next.config.ts` | ✅ **Corrigido e Provado** |
| **SEC-05** | Ausência de Trava de Produção no Script Destrutivo `reset-dev-data.ts` | **ALTA** | `scripts/reset-dev-data.ts` | ✅ **Corrigido e Provado** |
| **SEC-06** | Enumeração de Usuários por Timing Attack no Login e Recuperação | **MÉDIA** | `src/app/api/auth/login/route.ts`, `forgot-password` | ✅ **Corrigido e Provado** |
| **SEC-07** | Ausência de Verificação de Origin / CSRF Defense-in-Depth | **MÉDIA** | `src/middleware.ts` | ✅ **Corrigido e Provado** |
| **SEC-08** | DoS por Entrada de Array Desmedida em Reordenação e Migração Local | **MÉDIA** | `src/lib/validations.ts`, `tasks/reorder/route.ts` | ✅ **Corrigido e Provado** |
| **SEC-09** | Rate Limiting em Memória Ineficaz em Serverless (Vercel) | **ALTA** | `src/lib/rate-limit.ts`, `schema.prisma` | ✅ **Corrigido e Provado** |
| **SEC-10** | Falta de `.strict()` no Schema de Perfil (Mass Assignment) | **MÉDIA** | `src/lib/validations.ts` | ✅ **Corrigido e Provado** |
| **SEC-11** | Vulnerabilidade de Dependências Dev (deepmerge-ts e minimatch) | **BAIXA** | `package.json` (Prisma CLI e ESLint) | ℹ️ **Documentado (Dev-Only)** |
| **SEC-12** | Invalidação Server-side de Sessão Pós-Logout e Troca de Senha | **ALTA** | `src/lib/auth.ts`, `schema.prisma`, `logout/route.ts` | ✅ **Corrigido e Provado** |
| **SEC-13** | Checagem de AUTH_SECRET Derrubava `next build` em CI/Vercel | **MÉDIA** | `src/lib/auth.ts`, `src/middleware.ts` | ✅ **Corrigido e Provado** |
| **SEC-14** | Vulnerabilidade de Open Redirect no Parâmetro `from` de Login | **MÉDIA** | `src/app/login/page.tsx` | ✅ **Corrigido e Provado** |
| **SEC-15** | Truncamento Silencioso de Senhas Longas no Bcrypt (> 72 bytes) | **MÉDIA** | `src/lib/validations.ts` | ✅ **Corrigido e Provado** |

---

## 3. Evidências de Teste Real com Requisições HTTP (`scripts/security-integration.ts`)

Executado contra o servidor Next.js em produção (`next start -p 3005`):

```text
=======================================================
🛡️  SUÍTE DE TESTES DE INTEGRAÇÃO DE SEGURANÇA REAL
🎯 Alvo: http://localhost:3005 (Next.js Production Build)
=======================================================

📌 Item 1: Testando Rate Limiting Real e Cabeçalho Retry-After
  ✅ [PASS] Rate limiter bloqueia requisições excessivas com HTTP 429
  ✅ [PASS] Cabeçalho Retry-After está presente e válido (39s)

📌 Item 2: Verificando AUTH_SECRET em Runtime
  ✅ [PASS] Chave de assinatura JWT carregada com tamanho seguro (>= 32 bytes)

📌 Item 3: Inspecionando CSP e Cabeçalhos HTTP na Resposta Real
  ✅ [PASS] Cabeçalho Content-Security-Policy está presente na resposta
  ✅ [PASS] CSP utiliza Nonce criptográfico por requisição e strict-dynamic
  ✅ [PASS] CSP bloqueia embedding em iframes (frame-ancestors 'none')
  ✅ [PASS] X-Frame-Options está configurado como DENY
  ✅ [PASS] X-Content-Type-Options está configurado como nosniff
  ✅ [PASS] HSTS ativado com 2 anos e preload

📌 Item 4: Testando CSRF com Origin e Proxies Reais
  ✅ [PASS] Origin não autorizado (https://evil-attacker.com) é bloqueado com 403 (Recebido: 403)
  ✅ [PASS] Origin legítimo (http://localhost:3005) passa pelo middleware CSRF (Recebido: 401)
  ✅ [PASS] Requisição atrás de proxy com x-forwarded-host e Origin sincronizados passa pelo CSRF
  ✅ [PASS] Requisição com Sec-Fetch-Site: cross-site é bloqueada com 403

📌 Preparando Usuários para Testes de IDOR e Sessão...

📌 Item 5: Testando Ataques de IDOR entre Usuários A e B
  ✅ [PASS] IDOR bloqueado: User A não consegue editar registro do User B (Status: 404)
  ✅ [PASS] IDOR bloqueado: User A não consegue excluir registro do User B (Status: 404)
  ✅ [PASS] IDOR bloqueado: User A não consegue alterar aula do User B (Status: 404)
  ✅ [PASS] IDOR bloqueado: User A não consegue excluir aula do User B (Status: 404)
  ✅ [PASS] Autorização Admin: Usuário comum recebe 404 estrito ao tentar acessar /api/admin/metrics (Status: 404)

📌 Item 6: Testando Invalidação de Sessão e Atributos de Cookie
  ✅ [PASS] Cookie de autenticação possui a flag HttpOnly
  ✅ [PASS] Cookie de autenticação possui a flag SameSite=Lax
  ✅ [PASS] Cookie de autenticação possui a flag Path=/
  ✅ [PASS] Logout executado com sucesso e tokenVersion incrementado
  ✅ [PASS] Token revogado com sucesso: token reutilizado após logout retorna 401 (Recebido: 401)

📌 Item 7: Testando Recuperação de Senha Segura e Política
  ✅ [PASS] Recuperação de e-mail inexistente retorna 200 genérico sem enumeração
  ✅ [PASS] Mensagem genérica idêntica para e-mails cadastrados e não cadastrados
  ✅ [PASS] Token criptográfico seguro gerado para recuperação
  ✅ [PASS] Redefinição rejeita senha menor que 10 caracteres
  ✅ [PASS] Senha redefinida com sucesso com token válido
  ✅ [PASS] Token de uso único bloqueado na segunda tentativa de redefinição
  ✅ [PASS] Login com senha anterior é rejeitado com 401
  ✅ [PASS] Login com a nova senha redefinida autentica com sucesso (200)

=======================================================
📊 RESULTADO DA INTEGRAÇÃO: 31/31 Testes Reais Passaram.
🎉 TODOS OS TESTES DE INTEGRAÇÃO CONTRA O APP REAL PASSARAM!
=======================================================
```

---

## 4. O que Precisa Configurar na Vercel

Ao realizar o deploy na **Vercel**, configure as seguintes variáveis no painel do projeto (**Project Settings > Environment Variables**):

| Variável | Valor Recomendado / Descrição | Obrigatória? |
|---|---|---|
| `DATABASE_URL` | String de conexão pooled do Neon PostgreSQL | **Sim** |
| `DATABASE_URL_UNPOOLED` | String de conexão direta do Neon PostgreSQL | **Sim** |
| `AUTH_SECRET` | Chave aleatória forte de no mínimo 32 caracteres (ex: `openssl rand -hex 32`) | **Sim** |
| `APP_URL` | URL de produção da Vercel (ex: `https://organize-estudo.vercel.app`) | **Sim** (validação CSRF) |
| `ADMIN_EMAIL` | `ds2945294@gmail.com` | **Sim** (promove o David a ADMIN) |
| `UPSTASH_REDIS_REST_URL` | URL do banco Upstash Redis | *Opcional* (se omitido, o app usa a tabela compartilhada `rate_limit_buckets` no Neon Postgres) |
| `UPSTASH_REDIS_REST_TOKEN` | Token do Upstash Redis | *Opcional* |

---

## 5. Qualidade de Código e Build de Produção
- `npm run lint`: **0 erros, 0 avisos**.
- `npx next build`: **Compilação bem-sucedida** de todas as 23 rotas estáticas e dinâmicas (inclusive sem `AUTH_SECRET` definido na fase de build).
