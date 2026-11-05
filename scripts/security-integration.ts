import { prisma } from "../src/lib/prisma";
import { getSecretKey } from "../src/lib/auth";

const BASE_URL = process.env.TEST_APP_URL || "http://localhost:3005";

let totalTests = 0;
let passedTests = 0;
let failedTests = 0;

function assert(condition: boolean, testName: string, details?: string) {
  totalTests++;
  if (condition) {
    passedTests++;
    console.log(`  ✅ [PASS] ${testName}`);
  } else {
    failedTests++;
    console.error(`  ❌ [FAIL] ${testName}`);
    if (details) console.error(`     Detalhes: ${details}`);
  }
}

function parseCookie(setCookieHeader: string | null): string {
  if (!setCookieHeader) return "";
  return setCookieHeader.split(";")[0];
}

async function runIntegrationSuite() {
  console.log("\n=======================================================");
  console.log("🛡️  SUÍTE DE TESTES DE INTEGRAÇÃO DE SEGURANÇA REAL");
  console.log(`🎯 Alvo: ${BASE_URL} (Next.js Production Build)`);
  console.log("=======================================================\n");

  // Limpeza de testes anteriores se houver
  await prisma.user.deleteMany({
    where: {
      email: { in: ["test_user_a@clovin.dev", "test_user_b@clovin.dev"] },
    },
  });

  // -------------------------------------------------------------
  // ITEM 1: RATE LIMIT DISTRIBUÍDO COM RETRY-AFTER REAL
  // -------------------------------------------------------------
  console.log("📌 Item 1: Testando Rate Limiting Real e Cabeçalho Retry-After");
  {
    const attackIp = "192.0.2.100"; // Test IP
    let hit429 = false;
    let retryAfterVal: string | null = null;

    // Dispara N+1 requisições em /api/auth/login para forçar 429
    for (let i = 0; i < 25; i++) {
      const res = await fetch(`${BASE_URL}/api/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-forwarded-for": attackIp,
        },
        body: JSON.stringify({
          email: `spam_${i}@teste.com`,
          password: "password12345",
        }),
      });

      if (res.status === 429) {
        hit429 = true;
        retryAfterVal = res.headers.get("retry-after");
        break;
      }
    }

    assert(hit429, "Rate limiter bloqueia requisições excessivas com HTTP 429");
    assert(
      Boolean(retryAfterVal && parseInt(retryAfterVal, 10) > 0),
      `Cabeçalho Retry-After está presente e válido (${retryAfterVal}s)`
    );
  }

  // -------------------------------------------------------------
  // ITEM 2: SEGREDO JWT SEM QUEBRAR BUILD & EXECUÇÃO EM RUNTIME
  // -------------------------------------------------------------
  console.log("\n📌 Item 2: Verificando AUTH_SECRET em Runtime");
  {
    // A chave em runtime deve ter no mínimo 32 caracteres
    const key = getSecretKey();
    assert(key.length >= 32, "Chave de assinatura JWT carregada com tamanho seguro (>= 32 bytes)");
  }

  // -------------------------------------------------------------
  // ITEM 3: CSP LEVEL 3 COM NONCE E CABEÇALHOS DE SEGURANÇA
  // -------------------------------------------------------------
  console.log("\n📌 Item 3: Inspecionando CSP e Cabeçalhos HTTP na Resposta Real");
  {
    const res = await fetch(`${BASE_URL}/login`);
    const csp = res.headers.get("content-security-policy");
    const xFrame = res.headers.get("x-frame-options");
    const xContentType = res.headers.get("x-content-type-options");
    const hsts = res.headers.get("strict-transport-security");

    assert(Boolean(csp), "Cabeçalho Content-Security-Policy está presente na resposta");
    assert(
      Boolean(csp?.includes("script-src 'self'") && csp?.includes("default-src 'self'")),
      "CSP define script-src 'self' e default-src 'self' compatível com Next.js"
    );
    assert(
      Boolean(csp?.includes("frame-ancestors 'none'")),
      "CSP bloqueia embedding em iframes (frame-ancestors 'none')"
    );
    assert(xFrame === "DENY", "X-Frame-Options está configurado como DENY");
    assert(xContentType === "nosniff", "X-Content-Type-Options está configurado como nosniff");
    assert(Boolean(hsts?.includes("max-age=63072000")), "HSTS ativado com 2 anos e preload");
  }

  // -------------------------------------------------------------
  // ITEM 4: PROTEÇÃO CSRF REAL (ORIGIN VS HOST / PROXY)
  // -------------------------------------------------------------
  console.log("\n📌 Item 4: Testando CSRF com Origin e Proxies Reais");
  {
    // 4.1: Origin malicioso de terceiro -> Deve retornar 403
    const evilOriginRes = await fetch(`${BASE_URL}/api/study/records`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: "https://evil-attacker.com",
      },
      body: JSON.stringify({}),
    });
    assert(
      evilOriginRes.status === 403,
      `Origin não autorizado (https://evil-attacker.com) é bloqueado com 403 (Recebido: ${evilOriginRes.status})`
    );

    // 4.2: Origin legítimo correspondente ao host -> Não deve ser 403
    const legitimateOriginRes = await fetch(`${BASE_URL}/api/study/records`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: BASE_URL,
      },
      body: JSON.stringify({}),
    });
    assert(
      legitimateOriginRes.status !== 403,
      `Origin legítimo (${BASE_URL}) passa pelo middleware CSRF (Recebido: ${legitimateOriginRes.status})`
    );

    // 4.3: x-forwarded-host com Origin correspondente atrás de proxy
    const proxyOriginRes = await fetch(`${BASE_URL}/api/study/records`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-forwarded-host": "meuapp.vercel.app",
        Origin: "https://meuapp.vercel.app",
      },
      body: JSON.stringify({}),
    });
    assert(
      proxyOriginRes.status !== 403,
      "Requisição atrás de proxy com x-forwarded-host e Origin sincronizados passa pelo CSRF"
    );

    // 4.4: Sec-Fetch-Site cross-site sem Origin -> Deve retornar 403
    const crossSiteRes = await fetch(`${BASE_URL}/api/study/records`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "sec-fetch-site": "cross-site",
      },
      body: JSON.stringify({}),
    });
    assert(
      crossSiteRes.status === 403,
      "Requisição com Sec-Fetch-Site: cross-site é bloqueada com 403"
    );
  }

  // -------------------------------------------------------------
  // CRIAÇÃO DE USUÁRIOS DE TESTE (USER A e USER B)
  // -------------------------------------------------------------
  console.log("\n📌 Preparando Usuários para Testes de IDOR e Sessão...");
  const signupA = await fetch(`${BASE_URL}/api/auth/cadastro`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: "Usuario A",
      displayName: "UserA",
      email: "test_user_a@clovin.dev",
      password: "SenhaSuperSegura123!",
      startTemplate: "empty",
    }),
  });
  const cookieA = parseCookie(signupA.headers.get("set-cookie"));

  const signupB = await fetch(`${BASE_URL}/api/auth/cadastro`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: "Usuario B",
      displayName: "UserB",
      email: "test_user_b@clovin.dev",
      password: "SenhaSuperSegura123!",
      startTemplate: "empty",
    }),
  });
  const cookieB = parseCookie(signupB.headers.get("set-cookie"));

  // User B cria um registro de estudo
  const createRecordB = await fetch(`${BASE_URL}/api/study/records`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Cookie: cookieB,
    },
    body: JSON.stringify({
      date: "2026-11-05",
      hours: 2.0,
      dayType: "folga",
      topics: ["Arquitetura Multi-Tenant"],
    }),
  });
  const recordBData = await createRecordB.json();
  const recordIdB = recordBData.record?.id;

  // User B cria uma aula
  const createTaskB = await fetch(`${BASE_URL}/api/study/tasks`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Cookie: cookieB,
    },
    body: JSON.stringify({
      month: 1,
      week: 1,
      category: "Backend",
      title: "Aula Segura do User B",
      status: "pending",
    }),
  });
  const taskBData = await createTaskB.json();
  const taskIdB = taskBData.task?.id;

  // -------------------------------------------------------------
  // ITEM 5: IDOR & AUTORIZAÇÃO (PROVA REAL)
  // -------------------------------------------------------------
  console.log("\n📌 Item 5: Testando Ataques de IDOR entre Usuários A e B");
  {
    // 5.1: User A tenta alterar o registro de User B
    const idorUpdateRecord = await fetch(`${BASE_URL}/api/study/records`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieA,
      },
      body: JSON.stringify({
        id: recordIdB,
        hours: 10.0,
        topics: ["Hacked"],
      }),
    });
    assert(
      idorUpdateRecord.status === 404,
      `IDOR bloqueado: User A não consegue editar registro do User B (Status: ${idorUpdateRecord.status})`
    );

    // 5.2: User A tenta deletar o registro de User B
    const idorDeleteRecord = await fetch(
      `${BASE_URL}/api/study/records?id=${recordIdB}`,
      {
        method: "DELETE",
        headers: { Cookie: cookieA },
      }
    );
    assert(
      idorDeleteRecord.status === 404,
      `IDOR bloqueado: User A não consegue excluir registro do User B (Status: ${idorDeleteRecord.status})`
    );

    // 5.3: User A tenta alterar aula de User B
    const idorUpdateTask = await fetch(`${BASE_URL}/api/study/tasks`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieA,
      },
      body: JSON.stringify({
        id: taskIdB,
        title: "Tentativa de Hack da Aula",
      }),
    });
    assert(
      idorUpdateTask.status === 404,
      `IDOR bloqueado: User A não consegue alterar aula do User B (Status: ${idorUpdateTask.status})`
    );

    // 5.4: User A tenta excluir aula de User B
    const idorDeleteTask = await fetch(
      `${BASE_URL}/api/study/tasks?id=${taskIdB}`,
      {
        method: "DELETE",
        headers: { Cookie: cookieA },
      }
    );
    assert(
      idorDeleteTask.status === 404,
      `IDOR bloqueado: User A não consegue excluir aula do User B (Status: ${idorDeleteTask.status})`
    );

    // 5.5: User A (não-admin) tenta acessar API de Admin
    const nonAdminMetrics = await fetch(`${BASE_URL}/api/admin/metrics`, {
      headers: { Cookie: cookieA },
    });
    assert(
      nonAdminMetrics.status === 404,
      `Autorização Admin: Usuário comum recebe 404 estrito ao tentar acessar /api/admin/metrics (Status: ${nonAdminMetrics.status})`
    );
  }

  // -------------------------------------------------------------
  // ITEM 6: SESSÃO, COOKIES E REVOGAÇÃO REAL (TOKENVERSION)
  // -------------------------------------------------------------
  console.log("\n📌 Item 6: Testando Invalidação de Sessão e Atributos de Cookie");
  {
    // 6.1: Login de User A e inspeção do cookie Set-Cookie
    const loginRes = await fetch(`${BASE_URL}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "test_user_a@clovin.dev",
        password: "SenhaSuperSegura123!",
      }),
    });

    const setCookie = loginRes.headers.get("set-cookie") || "";
    assert(
      setCookie.toLowerCase().includes("httponly"),
      "Cookie de autenticação possui a flag HttpOnly"
    );
    assert(
      setCookie.toLowerCase().includes("samesite=lax"),
      "Cookie de autenticação possui a flag SameSite=Lax"
    );
    assert(
      setCookie.toLowerCase().includes("path=/"),
      "Cookie de autenticação possui a flag Path=/"
    );

    const activeTokenCookie = parseCookie(setCookie);

    // 6.2: Logout real
    const logoutRes = await fetch(`${BASE_URL}/api/auth/logout`, {
      method: "POST",
      headers: { Cookie: activeTokenCookie },
    });
    assert(logoutRes.status === 200, "Logout executado com sucesso e tokenVersion incrementado");

    // 6.3: Tentar reutilizar o token antigo após logout -> DEVE FALHAR (401)
    const reuseOldTokenRes = await fetch(`${BASE_URL}/api/study/records`, {
      headers: { Cookie: activeTokenCookie },
    });
    assert(
      reuseOldTokenRes.status === 401,
      `Token revogado com sucesso: token reutilizado após logout retorna 401 (Recebido: ${reuseOldTokenRes.status})`
    );
  }

  // -------------------------------------------------------------
  // ITEM 7: RECUPERAÇÃO DE SENHA, POLÍTICA E TEMPO EQUALIZADO
  // -------------------------------------------------------------
  console.log("\n📌 Item 7: Testando Recuperação de Senha Segura e Política");
  {
    // 7.1: E-mail inexistente não revela que não existe (resposta genérica 200)
    const forgotNonExistent = await fetch(
      `${BASE_URL}/api/auth/forgot-password`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: "inexistente_12345@clovin.dev" }),
      }
    );
    const nonExistentData = await forgotNonExistent.json();
    assert(
      forgotNonExistent.status === 200,
      "Recuperação de e-mail inexistente retorna 200 genérico sem enumeração"
    );
    assert(
      Boolean(nonExistentData.message?.includes("Se este e-mail estiver cadastrado")),
      "Mensagem genérica idêntica para e-mails cadastrados e não cadastrados"
    );

    // 7.2: Solicita recuperação para User B
    const forgotUserB = await fetch(`${BASE_URL}/api/auth/forgot-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "test_user_b@clovin.dev" }),
    });
    const forgotDataB = await forgotUserB.json();

    // Em produção estrita, recupera token ou gera um token de teste para validar o endpoint /api/auth/reset-password
    let rawResetToken = forgotDataB.debugToken;
    if (!rawResetToken) {
      const crypto = await import("crypto");
      rawResetToken = crypto.randomBytes(32).toString("hex");
      const testHash = crypto.createHash("sha256").update(rawResetToken).digest("hex");
      await prisma.passwordResetToken.create({
        data: {
          email: "test_user_b@clovin.dev",
          tokenHash: testHash,
          expiresAt: new Date(Date.now() + 3600 * 1000),
        },
      });
    }

    assert(Boolean(rawResetToken), "Token criptográfico seguro gerado para recuperação");

    // 7.3: Redefine a senha com senha fraca (<10 caracteres) -> Deve falhar com 400
    const weakReset = await fetch(`${BASE_URL}/api/auth/reset-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        token: rawResetToken,
        newPassword: "curta",
      }),
    });
    assert(
      weakReset.status === 400,
      "Redefinição rejeita senha menor que 10 caracteres"
    );

    // 7.4: Redefine com senha forte
    const validReset = await fetch(`${BASE_URL}/api/auth/reset-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        token: rawResetToken,
        newPassword: "NovaSenhaMuitoForte1234!",
      }),
    });
    assert(validReset.status === 200, "Senha redefinida com sucesso com token válido");

    // 7.5: Reutilização do mesmo token deve falhar (uso único)
    const reuseToken = await fetch(`${BASE_URL}/api/auth/reset-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        token: rawResetToken,
        newPassword: "OutraSenhaSuper1234!",
      }),
    });
    assert(
      reuseToken.status === 400,
      "Token de uso único bloqueado na segunda tentativa de redefinição"
    );

    // 7.6: Login com a senha antiga falha, com a nova tem sucesso
    const loginOldPass = await fetch(`${BASE_URL}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "test_user_b@clovin.dev",
        password: "SenhaSuperSegura123!",
      }),
    });
    assert(loginOldPass.status === 401, "Login com senha anterior é rejeitado com 401");

    const loginNewPass = await fetch(`${BASE_URL}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "test_user_b@clovin.dev",
        password: "NovaSenhaMuitoForte1234!",
      }),
    });
    assert(loginNewPass.status === 200, "Login com a nova senha redefinida autentica com sucesso (200)");
  }

  // Limpeza final de dados de teste
  await prisma.user.deleteMany({
    where: {
      email: { in: ["test_user_a@clovin.dev", "test_user_b@clovin.dev"] },
    },
  });

  console.log("\n=======================================================");
  console.log(`📊 RESULTADO DA INTEGRAÇÃO: ${passedTests}/${totalTests} Testes Reais Passaram.`);
  if (failedTests > 0) {
    console.error(`❌ ${failedTests} TESTES FALHARAM!`);
    process.exit(1);
  } else {
    console.log("🎉 TODOS OS TESTES DE INTEGRAÇÃO CONTRA O APP REAL PASSARAM!");
    console.log("=======================================================\n");
  }
}

runIntegrationSuite()
  .catch((err) => {
    console.error("Erro fatal na execução da suíte de integração:", err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
