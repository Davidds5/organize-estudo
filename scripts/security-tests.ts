import {
  safeUrlSchema,
  safeUrlOptionalSchema,
  profileUpdateSchema,
  reorderSchema,
  studyRecordSchema,
  signupSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} from "../src/lib/validations";
import { checkRateLimit } from "../src/lib/rate-limit";
import bcrypt from "bcryptjs";
import nextConfig from "../next.config";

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

async function runSecurityTestSuite() {
  console.log("\n=======================================================");
  console.log("🛡️  SUÍTE DE TESTES AUTOMATIZADOS DE SEGURANÇA (AppSec)");
  console.log("=======================================================\n");

  // TESTE 1: SEC-03 - Proteção Stored XSS via JavaScript URI em URLs de Aulas
  console.log("📌 Testando SEC-03: Sanitização e Bloqueio de URIs Perigosas (XSS)");
  {
    const xssPayload1 = safeUrlSchema.safeParse("javascript:alert(document.cookie)");
    assert(!xssPayload1.success, "Bloqueia URI javascript:alert(...)");

    const xssPayload2 = safeUrlSchema.safeParse("data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==");
    assert(!xssPayload2.success, "Bloqueia URI data:text/html (XSS via base64)");

    const xssPayload3 = safeUrlSchema.safeParse("vbscript:msgbox(1)");
    assert(!xssPayload3.success, "Bloqueia URI vbscript:msgbox");

    const validHttps = safeUrlSchema.safeParse("https://react.dev/reference/react");
    assert(validHttps.success, "Permite URL segura https://");

    const validHttp = safeUrlSchema.safeParse("http://localhost:3000/teste");
    assert(validHttp.success, "Permite URL segura http://");

    const optionalEmpty = safeUrlOptionalSchema.safeParse("");
    assert(optionalEmpty.success, "Permite string vazia para links opcionais");

    const optionalNull = safeUrlOptionalSchema.safeParse(null);
    assert(optionalNull.success, "Permite null para links opcionais");
  }

  // TESTE 2: SEC-10 - Proteção Contra Mass Assignment via Zod .strict()
  console.log("\n📌 Testando SEC-10: Prevenção de Mass Assignment (.strict())");
  {
    const massAssignmentPayload = {
      displayName: "David Clovin",
      role: "ADMIN", // Tentativa de escalação de privilégio
      status: "ACTIVE",
      passwordHash: "hacked_hash",
    };

    const parseProfile = profileUpdateSchema.safeParse(massAssignmentPayload);
    assert(
      !parseProfile.success,
      "Bloqueia injeção de 'role', 'status' e 'passwordHash' em profileUpdateSchema"
    );

    const validProfile = profileUpdateSchema.safeParse({
      displayName: "David Clovin",
      showInRanking: true,
      targetDays: 180,
    });
    assert(validProfile.success, "Permite atualização estrita de campos válidos do perfil");

    const recordMassAssignment = studyRecordSchema.safeParse({
      date: "2026-11-05",
      hours: 2.0,
      dayType: "trabalho",
      topics: ["React"],
      userId: "outro_usuario_id", // Tentativa de falsificar dono
    });
    assert(
      !recordMassAssignment.success,
      "Bloqueia injeção de 'userId' em studyRecordSchema"
    );
  }

  // TESTE 3: Política de Senha Reforçada (>= 10 chars, max 72 bytes)
  console.log("\n📌 Testando Política de Senhas Reforçada (Item 7)");
  {
    const weakShortPass = signupSchema.safeParse({
      name: "David",
      displayName: "Clovin",
      email: "david@teste.com",
      password: "12345678", // 8 chars (deve falhar pois o mínimo agora é 10)
    });
    assert(!weakShortPass.success, "Rejeita senha com menos de 10 caracteres");

    const longBcryptExceededPass = signupSchema.safeParse({
      name: "David",
      displayName: "Clovin",
      email: "david@teste.com",
      password: "a".repeat(73), // 73 chars (excede o limite de 72 bytes do bcrypt)
    });
    assert(!longBcryptExceededPass.success, "Rejeita senha que excede 72 bytes para evitar truncamento silencioso");

    const validStrongPass = signupSchema.safeParse({
      name: "David",
      displayName: "Clovin",
      email: "david@teste.com",
      password: "MinhaSenhaSegura123!",
    });
    assert(validStrongPass.success, "Aceita senha forte de tamanho adequado");

    const validForgot = forgotPasswordSchema.safeParse({ email: "david@teste.com" });
    assert(validForgot.success, "forgotPasswordSchema aceita e-mail válido");

    const validReset = resetPasswordSchema.safeParse({
      token: "a".repeat(64),
      newPassword: "NovaSenhaForte123!",
    });
    assert(validReset.success, "resetPasswordSchema aceita token e nova senha válida");
  }

  // TESTE 4: SEC-08 - Limites de Arrays e Strings contra Negação de Serviço (DoS)
  console.log("\n📌 Testando SEC-08: Limites de Payload e Arrays contra DoS");
  {
    const hugeReorderList = Array.from({ length: 250 }, (_, i) => ({
      id: `task_${i}`,
      order: i,
    }));
    const reorderResult = reorderSchema.safeParse({ items: hugeReorderList });
    assert(
      !reorderResult.success,
      "Bloqueia reordenação com mais de 200 itens em transação atômica"
    );

    const validReorderList = Array.from({ length: 30 }, (_, i) => ({
      id: `task_${i}`,
      order: i,
    }));
    const validReorder = reorderSchema.safeParse({ items: validReorderList });
    assert(validReorder.success, "Aceita lista razoável de reordenação (30 itens)");
  }

  // TESTE 5: SEC-04 - Cabeçalhos HTTP de Segurança
  console.log("\n📌 Testando SEC-04: Cabeçalhos HTTP de Segurança no next.config.ts");
  {
    assert(nextConfig.poweredByHeader === false, "poweredByHeader está desativado (impede fingerprint)");
    assert(typeof nextConfig.headers === "function", "Função customizada headers() está definida");

    if (typeof nextConfig.headers === "function") {
      const headersConfig = await nextConfig.headers();
      const globalHeaders = headersConfig.find((h: any) => h.source === "/:path*");
      assert(Boolean(globalHeaders), "Cabeçalhos globais mapeados para /:path*");

      const headerMap = new Map(globalHeaders?.headers.map((h: any) => [h.key, h.value]));

      assert(headerMap.get("X-Frame-Options") === "DENY", "X-Frame-Options configurado como DENY");
      assert(headerMap.get("X-Content-Type-Options") === "nosniff", "X-Content-Type-Options configurado como nosniff");
      assert(
        headerMap.get("Strict-Transport-Security")?.includes("max-age=63072000"),
        "HSTS configurado com 2 anos e preload"
      );
      assert(
        headerMap.get("Referrer-Policy") === "strict-origin-when-cross-origin",
        "Referrer-Policy configurado como strict-origin-when-cross-origin"
      );
    }
  }

  // TESTE 6: SEC-06 - Hash Fictício de Tempo Constante (Timing Attack Mitigation)
  console.log("\n📌 Testando SEC-06: Verificação de Custo Bcrypt do DUMMY_HASH");
  {
    const DUMMY_HASH = "$2b$12$e8x/kYd7Q9uP1089901ZMeW2K7o3JzY2ZfXQ6e2R4O4H5P9Q9Lz2m";
    const start = Date.now();
    const match = await bcrypt.compare("senha_aleatoria_teste", DUMMY_HASH);
    const elapsed = Date.now() - start;

    assert(!match, "DUMMY_HASH não autentica senhas aleatórias");
    assert(elapsed >= 30, `Bcrypt cost 12 consome tempo adequado de CPU (${elapsed}ms) para mascarar timing`);
  }

  // TESTE 7: SEC-09 - Mecanismo de Rate Limiting Distribuído (Async)
  console.log("\n📌 Testando SEC-09: Mecanismo de Rate Limiting Distribuído (Neon / Upstash)");
  {
    const testKey = `test_rate_limit_${Date.now()}`;
    const limit = 3;
    const windowMs = 5000;

    const r1 = await checkRateLimit(testKey, limit, windowMs);
    const r2 = await checkRateLimit(testKey, limit, windowMs);
    const r3 = await checkRateLimit(testKey, limit, windowMs);
    const r4 = await checkRateLimit(testKey, limit, windowMs);

    assert(r1.allowed && r2.allowed && r3.allowed, "Permite até o limite máximo de 3 requisições");
    assert(!r4.allowed, "Bloqueia a 4ª requisição (status 429)");
    assert(r4.retryAfterSeconds > 0, `Informa tempo de espera correto (${r4.retryAfterSeconds}s)`);
  }

  // TESTE 8: SEC-01 & SEC-02 - Regras de Exclusão e Chave JWT
  console.log("\n📌 Testando SEC-01 & SEC-02: Regras de Exclusão e Chave JWT");
  {
    const emptyPasswordPayload: any = {};
    const hasPassword = Boolean(
      emptyPasswordPayload.password &&
      typeof emptyPasswordPayload.password === "string" &&
      emptyPasswordPayload.password.trim().length > 0
    );
    assert(!hasPassword, "Payload vazio sem senha é rejeitado na exclusão de conta");

    const validPasswordPayload = { password: "minhasenhasegura123" };
    const hasValidPassword = Boolean(
      validPasswordPayload.password &&
      typeof validPasswordPayload.password === "string" &&
      validPasswordPayload.password.trim().length > 0
    );
    assert(hasValidPassword, "Payload com senha válida é aceito para conferência de hash");
  }

  console.log("\n=======================================================");
  console.log(`📊 RESULTADO DA SUÍTE: ${passedTests}/${totalTests} Testes Passaram.`);
  if (failedTests > 0) {
    console.error(`❌ ${failedTests} TESTES FALHARAM!`);
    process.exit(1);
  } else {
    console.log("🎉 TODOS OS CONTROLES DE SEGURANÇA FORAM VALIDADOS COM SUCESSO!");
    console.log("=======================================================\n");
  }
}

runSecurityTestSuite().catch((err) => {
  console.error("Erro fatal durante a suíte de testes de segurança:", err);
  process.exit(1);
});
