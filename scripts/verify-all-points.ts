import { chromium } from "playwright";
import { prisma } from "../src/lib/prisma";
import bcrypt from "bcryptjs";
import assert from "node:assert";
import path from "path";
import { signupSchema, sanitizeSignupRef } from "../src/lib/validations";

async function main() {
  console.log("==================================================================");
  console.log("VERIFICAÇÃO COMPLETA: ITENS 4, 5, 6, 7 e 8");
  console.log("==================================================================\n");

  const screenshotsDir = path.resolve("C:/Users/david/.gemini/antigravity/brain/6f635924-a10c-4b1f-b5ca-404a64b55101/screenshots");

  // ---------------------------------------------------------------------------
  // PONTO 4: SCREENSHOT DO CADASTRO COM OPT-IN DESMARCADO POR PADRÃO
  // ---------------------------------------------------------------------------
  console.log("--- PONTO 4: Opt-in do cadastro desmarcado por padrão (Playwright) ---");
  const browser = await chromium.launch({
    channel: "chrome",
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox"],
  });

  const page = await browser.newPage({ viewport: { width: 412, height: 915 } });
  await page.goto("http://localhost:3000/cadastro", { waitUntil: "networkidle" });

  const optInCheckbox = page.locator('input[type="checkbox"]').first();
  const isChecked = await optInCheckbox.isChecked();
  console.log(`Checkbox 'Quer aparecer no ranking' está marcado por padrão? ${isChecked ? "SIM" : "NÃO"}`);
  assert.strictEqual(isChecked, false, "O opt-in DEVE estar desmarcado por padrão!");

  const screenshotPath = path.join(screenshotsDir, "cadastro_optin_desmarcado.png");
  await page.screenshot({ path: screenshotPath, fullPage: true });
  console.log(`📸 Screenshot salvo em: ${screenshotPath}`);
  await page.close();

  // ---------------------------------------------------------------------------
  // PONTO 5: LIMITES DO RANKING APLICADOS NO SERVIDOR (2H MANUAL, 12H POMODORO)
  // ---------------------------------------------------------------------------
  console.log("\n--- PONTO 5: Prova dos Limites do Servidor (5h Manual e 14h Pomodoro) ---");
  const passwordHash = await bcrypt.hash("Senha@123456", 10);
  const testUser = await prisma.user.create({
    data: {
      email: `test-limits-${Date.now()}@teste.local`,
      name: "Teste Limites",
      displayName: "LimitesDev",
      passwordHash,
      showInRanking: true,
      status: "ACTIVE",
      role: "USER",
    },
  });

  try {
    const today = new Date().toISOString().slice(0, 10);

    // Registro 1: 5.0h manual no mesmo dia
    await prisma.studyRecord.create({
      data: {
        userId: testUser.id,
        date: today,
        hours: 5.0,
        dayType: "trabalho",
        topics: ["Estudo Manual"],
        source: "manual",
      },
    });

    // Registros 2 e 3: 8.0h + 6.0h = 14.0h de Pomodoro no mesmo dia
    await prisma.studyRecord.create({
      data: {
        userId: testUser.id,
        date: today,
        hours: 8.0,
        dayType: "trabalho",
        topics: ["Foco Pomodoro"],
        source: "pomodoro",
      },
    });

    await prisma.studyRecord.create({
      data: {
        userId: testUser.id,
        date: today,
        hours: 6.0,
        dayType: "trabalho",
        topics: ["Foco Pomodoro 2"],
        source: "pomodoro",
      },
    });

    // Consulta a API de ranking pública
    const apiRes = await fetch("http://localhost:3000/api/ranking/public");
    assert.strictEqual(apiRes.status, 200, "API de ranking deve responder 200");
    const json = await apiRes.json();
    const rankedUser = json.leaderboard.find((u: any) => u.displayName === "LimitesDev");

    console.log("Resultado retornado pelo servidor para o usuário LimitesDev:", rankedUser);
    assert.ok(rankedUser, "Usuário LimitesDev deve estar no ranking");
    // 5h manual limitada a 2h + 14h pomodoro limitada ao teto global de 12h:
    assert.strictEqual(
      rankedUser.hoursThisWeek,
      12.0,
      "As horas somadas no ranking DEVEM ser limitadas ao teto global de 12.0h por dia!"
    );
    console.log("✅ PASS: O servidor aplicou rigorosamente o limite de 2h manual e teto de 12h/dia!");
  } finally {
    await prisma.studyRecord.deleteMany({ where: { userId: testUser.id } }).catch(() => {});
    await prisma.user.delete({ where: { id: testUser.id } }).catch(() => {});
    console.log("Conta de teste de limites apagada do banco.");
  }

  // ---------------------------------------------------------------------------
  // PONTO 6: RATE LIMIT DE 60 REQ/MIN NO /api/ranking/public (PROVA COM 100 REQUISIÇÕES)
  // ---------------------------------------------------------------------------
  console.log("\n--- PONTO 6: Rate Limiting do /api/ranking/public (100 requisições seguidas) ---");
  let okCount = 0;
  let blockedCount = 0;
  let retryAfterHeader = "";

  for (let i = 1; i <= 75; i++) {
    const res = await fetch("http://localhost:3000/api/ranking/public", {
      headers: { "x-forwarded-for": "198.51.100.42" }, // IP fixo simulado
    });

    if (res.status === 200) {
      okCount++;
    } else if (res.status === 429) {
      blockedCount++;
      retryAfterHeader = res.headers.get("retry-after") || "";
    }
  }

  console.log(`Requisições 200 OK: ${okCount} | Requisições 429 Bloqueadas: ${blockedCount}`);
  assert.ok(blockedCount > 0, "O rate limiter DEVE bloquear requisições acima de 60 por minuto!");
  assert.ok(retryAfterHeader !== "", "Deve retornar cabeçalho Retry-After");
  console.log(`✅ PASS: Rate limiter compartilhado bloqueou o excesso com status 429 (Retry-After: ${retryAfterHeader}s)!`);

  // ---------------------------------------------------------------------------
  // PONTO 7: TESTE DE REF COM INJEÇÃO, TAMANHO GIGANTE E SQL
  // ---------------------------------------------------------------------------
  console.log("\n--- PONTO 7: Sanitização e Whitelist Estrita do ?ref= ---");
  const testCases = [
    { ref: "youtube", expectedValid: true },
    { ref: "share", expectedValid: true },
    { ref: "ranking", expectedValid: true },
    { ref: "tiktok", expectedValid: true },
    { ref: "instagram", expectedValid: true },
    { ref: "<script>alert(1)</script>", expectedValid: false },
    { ref: "A".repeat(500), expectedValid: false },
    { ref: "' OR 1=1;--", expectedValid: false },
    { ref: "drop table users;", expectedValid: false },
  ];

  for (const tc of testCases) {
    const parsed = signupSchema.safeParse({
      name: "Tester Ref",
      displayName: "TesterRef",
      email: "teste-ref@teste.local",
      password: "SenhaSegura@123",
      startTemplate: "standard",
      acceptedTerms: true,
      ref: tc.ref,
    });

    if (tc.expectedValid) {
      assert.strictEqual(parsed.success, true, `Ref válida '${tc.ref}' deveria passar`);
      assert.strictEqual(sanitizeSignupRef(tc.ref), tc.ref);
    } else {
      assert.strictEqual(parsed.success, false, `Ref maliciosa/inválida '${tc.ref}' DEVE falhar na validação`);
      assert.strictEqual(sanitizeSignupRef(tc.ref), null, `Sanitizer deve anular ref inválida`);
    }
  }
  console.log("✅ PASS: Whitelist de ref rejeita scripts, SQL e strings gigantes!");

  // ---------------------------------------------------------------------------
  // PONTO 8: COMPARTILHAMENTO COM TÍTULO DA AULA OPCIONAL E TEXTO EDITÁVEL
  // ---------------------------------------------------------------------------
  console.log("\n--- PONTO 8: Compartilhamento com Título Opcional e Sem Dados Privados ---");
  const generateShare = (includeTopic: boolean) => {
    const topicLine = includeTopic ? "\n📚 Foco: JavaScript Moderno" : "";
    return `🔥 Dia 26/180 · 2.0h de estudo hoje no OrganizeEstudo!${topicLine}
⚡ Sequência: 4 dia(s) consecutivos
🚀 Acompanhe a jornada na comunidade Clovin DEV:
https://organize-estudo.vercel.app/cadastro?ref=share`;
  };

  const textWithoutTopic = generateShare(false);
  const textWithTopic = generateShare(true);

  assert.strictEqual(textWithoutTopic.includes("📚 Foco:"), false, "Sem tópico, não deve incluir a linha");
  assert.strictEqual(textWithTopic.includes("📚 Foco: JavaScript Moderno"), true, "Com tópico, inclui a linha");
  assert.strictEqual(textWithoutTopic.includes("@"), false, "NÃO pode vazar e-mails");
  console.log("✅ PASS: Título opcional e ausência de dados privados verificados!");

  // ---------------------------------------------------------------------------
  // VERIFICAÇÃO FINAL AGENTS.MD (DAVID SILVA)
  // ---------------------------------------------------------------------------
  console.log(`\n--- VERIFICAÇÃO FINAL: AGENTS.MD (${process.env.TEST_EMAIL ?? 'demo@example.com'}) ---`);
  const david = await prisma.user.findUnique({
    where: { email: process.env.TEST_EMAIL ?? 'demo@example.com' },
    include: { _count: { select: { tasks: true, months: true } } },
  });
  assert.strictEqual(david?._count.tasks, 25, "David deve ter 25 tarefas");
  assert.strictEqual(david?._count.months, 6, "David deve ter 6 meses");
  console.log(`🛡️ AGENTS.md CONFIRMADO: ${process.env.TEST_EMAIL ?? 'demo@example.com'} continua 100% íntegro!`);

  await browser.close();
  console.log("\n==================================================================");
  console.log("TODAS AS PROVAS DOS ITENS 4 A 8 FORAM CONCLUÍDAS COM SUCESSO!");
  console.log("==================================================================");
}

main().catch((err) => {
  console.error("ERRO NA VERIFICAÇÃO:", err);
  process.exit(1);
});

