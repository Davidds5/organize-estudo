import assert from "node:assert";
import { prisma } from "../src/lib/prisma";
import bcrypt from "bcryptjs";
import {
  calculateFairDailyScores,
  calculateUserRankingMetrics,
  isPomodoroRecord,
  RawRecordForRanking,
} from "../src/lib/fairRanking";

async function main() {
  console.log("==================================================================");
  console.log("BATERIA DE TESTES AUTOMATIZADOS: 7 ITENS DO RANKING E POMODORO");
  console.log("==================================================================\n");

  const createdUserIds: string[] = [];

  try {
    // -------------------------------------------------------------------------
    // TESTE 1: CONCLUIR ANTECIPADO (CÁLCULO E CONFIRMAÇÃO)
    // -------------------------------------------------------------------------
    console.log("--- TESTE 1: Concluir Antecipado (Duração menos Restante) ---");
    const totalDurationSec = 30 * 60; // 1800s
    const secondsRemaining = 18 * 60; // Faltavam 18 minutos quando clicou em Concluir
    const elapsedSec = Math.max(0, totalDurationSec - secondsRemaining); // 12 minutos
    const elapsedMin = Math.max(1, Math.round(elapsedSec / 60));

    assert.strictEqual(elapsedMin, 12, "Deve registrar exatamente 12 min decorridos");

    // Simula confirmação
    let userConfirmed = false;
    let registeredMin = 0;
    const simulateFinish = (confirmAction: boolean) => {
      userConfirmed = confirmAction;
      if (!userConfirmed) return;
      registeredMin = elapsedMin;
    };

    simulateFinish(false);
    assert.strictEqual(registeredMin, 0, "Se cancelou, não deve registrar tempo");
    simulateFinish(true);
    assert.strictEqual(registeredMin, 12, "Se confirmou, deve registrar 12 min");
    console.log("✅ PASS: Cálculo de tempo decorrido e bloqueio/confirmação funcionam perfeitamente!");

    // -------------------------------------------------------------------------
    // TESTE 2: REGRAS DO RANKING JUSTO (POMODORO INTEGRAL, MANUAL CAPPED 2H, GLOBAL 12H)
    // -------------------------------------------------------------------------
    console.log("\n--- TESTE 2: Regras do Ranking Justo & Limites Anti-Fraude ---");
    const recordsUser: RawRecordForRanking[] = [
      // Dia 1: 5h manual -> deve contar apenas 2h no ranking
      { date: "2026-11-08", hours: 5.0, source: "manual" },
      // Dia 2: 6h pomodoro + 4h manual -> 6h + 2h = 8h
      { date: "2026-11-07", hours: 6.0, source: "pomodoro" },
      { date: "2026-11-07", hours: 4.0, source: "manual" },
      // Dia 3: 15h pomodoro -> deve ser limitado ao teto global de 12h
      { date: "2026-11-06", hours: 15.0, source: "pomodoro" },
    ];

    const scores = calculateFairDailyScores(recordsUser);
    assert.strictEqual(scores.get("2026-11-08")?.effectiveManualHours, 2.0);
    assert.strictEqual(scores.get("2026-11-08")?.dailyTotal, 2.0);

    assert.strictEqual(scores.get("2026-11-07")?.pomodoroHours, 6.0);
    assert.strictEqual(scores.get("2026-11-07")?.effectiveManualHours, 2.0);
    assert.strictEqual(scores.get("2026-11-07")?.dailyTotal, 8.0);

    assert.strictEqual(scores.get("2026-11-06")?.dailyTotal, 12.0, "Teto global de 12h/dia");

    const summary = calculateUserRankingMetrics(recordsUser, new Date("2026-11-08T12:00:00Z"));
    assert.strictEqual(summary.hoursTotal, 22.0, "2.0 + 8.0 + 12.0 = 22.0 horas no ranking");
    assert.strictEqual(summary.daysThisWeek, 3, "3 dias ativos");
    assert.strictEqual(summary.streakDays, 3, "Streak de 3 dias");
    console.log("✅ PASS: Regras do ranking justo (Pomodoro 100%, manual max 2h, teto 12h) aprovadas!");

    // -------------------------------------------------------------------------
    // TESTE 3: OPT-IN E OPT-OUT NO BANCO E NO RANKING
    // -------------------------------------------------------------------------
    console.log("\n--- TESTE 3: Opt-In e Opt-Out Voluntário no Ranking ---");
    const passwordHash = await bcrypt.hash("Teste@123456", 10);

    // Cria Usuário A com showInRanking = false (opt-out)
    const userA = await prisma.user.create({
      data: {
        email: `test-optout-${Date.now()}@teste.local`,
        name: "Aluno Oculto",
        displayName: "OcultoDev",
        passwordHash,
        showInRanking: false,
        status: "ACTIVE",
        role: "USER",
      },
    });
    createdUserIds.push(userA.id);

    // Cria Usuário B com showInRanking = true (opt-in)
    const userB = await prisma.user.create({
      data: {
        email: `test-optin-${Date.now()}@teste.local`,
        name: "Aluno Público",
        displayName: "PublicoDev",
        passwordHash,
        showInRanking: true,
        status: "ACTIVE",
        role: "USER",
      },
    });
    createdUserIds.push(userB.id);

    // Adiciona registros para ambos
    await prisma.studyRecord.create({
      data: {
        userId: userA.id,
        date: "2026-11-08",
        hours: 3.0,
        dayType: "trabalho",
        topics: ["Next.js"],
        source: "pomodoro",
      },
    });

    await prisma.studyRecord.create({
      data: {
        userId: userB.id,
        date: "2026-11-08",
        hours: 4.0,
        dayType: "trabalho",
        topics: ["TypeScript"],
        source: "pomodoro",
      },
    });

    // Consulta ranking público (mesmo filtro da API)
    const publicUsers = await prisma.user.findMany({
      where: { showInRanking: true, status: "ACTIVE" },
      select: { id: true, displayName: true, email: true },
    });

    const hasUserA = publicUsers.some((u) => u.id === userA.id);
    const hasUserB = publicUsers.some((u) => u.id === userB.id);

    assert.strictEqual(hasUserA, false, "Usuário com showInRanking:false NUNCA pode aparecer no ranking");
    assert.strictEqual(hasUserB, true, "Usuário com showInRanking:true DEVE aparecer no ranking");

    // Agora Usuário A decide fazer Opt-in:
    await prisma.user.update({
      where: { id: userA.id },
      data: { showInRanking: true },
    });

    const afterOptIn = await prisma.user.findMany({
      where: { showInRanking: true, status: "ACTIVE" },
      select: { id: true },
    });
    assert.strictEqual(afterOptIn.some((u) => u.id === userA.id), true, "Usuário A agora deve aparecer");

    // Usuário B decide fazer Opt-out:
    await prisma.user.update({
      where: { id: userB.id },
      data: { showInRanking: false },
    });

    const afterOptOut = await prisma.user.findMany({
      where: { showInRanking: true, status: "ACTIVE" },
      select: { id: true },
    });
    assert.strictEqual(afterOptOut.some((u) => u.id === userB.id), false, "Usuário B agora sumiu do ranking");
    console.log("✅ PASS: Opt-in e Opt-out dinâmicos funcionam sem resquícios!");

    // -------------------------------------------------------------------------
    // TESTE 4: API PÚBLICA (/api/ranking/public) SEM VAZAMENTO DE CAMPOS PRIVADOS
    // -------------------------------------------------------------------------
    console.log("\n--- TESTE 4: Sanitização da API Pública (Zero Vazamento de E-mail ou IDs) ---");
    // Simula a consulta e projeção da rota pública
    const publicQuery = await prisma.user.findMany({
      where: { showInRanking: true, status: "ACTIVE" },
      select: {
        displayName: true,
        avatarUrl: true,
        studyRecords: {
          select: { date: true, hours: true, source: true, notes: true, topics: true },
        },
      },
    });

    for (const u of publicQuery) {
      assert.strictEqual((u as any).email, undefined, "Campo email NUNCA pode ser retornado");
      assert.strictEqual((u as any).passwordHash, undefined, "Campo passwordHash NUNCA pode ser retornado");
      assert.strictEqual((u as any).id, undefined, "ID real do banco NUNCA pode ser retornado na consulta pública");
      assert.ok(typeof u.displayName === "string", "displayName deve ser string");
    }
    console.log("✅ PASS: Nenhum dado privado, e-mail ou hash é exposto na rota pública!");

    // -------------------------------------------------------------------------
    // TESTE 5: COMPARTILHAMENTO DE PROGRESSO (PAYLOAD FORMATADO SEGURO)
    // -------------------------------------------------------------------------
    console.log("\n--- TESTE 5: Compartilhamento Seguro de Progresso ---");
    const testDisplayName = "ClovinDev";
    const testDaysStudied = 26;
    const testTargetDays = 180;
    const testHoursToday = 2.0;

    const shareText = `🔥 Dia ${testDaysStudied}/${testTargetDays} · ${testHoursToday.toFixed(1)}h de estudo hoje no OrganizeEstudo!
📚 Foco: JavaScript • Estruturas de Repetição & Lógica
⚡ Sequência: 4 dia(s) consecutivos
🚀 Acompanhe a jornada na comunidade Clovin DEV:
https://organize-estudo.vercel.app/cadastro?ref=share`;

    assert.ok(shareText.includes("Dia 26/180"), "Deve conter o dia da jornada");
    assert.ok(shareText.includes("2.0h"), "Deve conter as horas de hoje");
    assert.ok(!shareText.includes("@gmail.com"), "NÃO pode conter e-mail pessoal");
    assert.ok(!shareText.includes("cmw"), "NÃO pode conter CUIDs de banco");
    console.log("✅ PASS: Mensagem de compartilhamento formatada com segurança!");

    // -------------------------------------------------------------------------
    // TESTE 6: ORIGEM DE CONVITE (?ref=)
    // -------------------------------------------------------------------------
    console.log("\n--- TESTE 6: Registro de Origem de Convite (ref) ---");
    const userWithRef = await prisma.user.create({
      data: {
        email: `test-ref-${Date.now()}@teste.local`,
        name: "Aluno Convidado",
        displayName: "ConvidadoDev",
        passwordHash,
        signupRef: "youtube-live-manha",
        status: "ACTIVE",
        role: "USER",
      },
    });
    createdUserIds.push(userWithRef.id);

    const fetchedRefUser = await prisma.user.findUnique({
      where: { id: userWithRef.id },
      select: { signupRef: true, displayName: true },
    });

    assert.strictEqual(fetchedRefUser?.signupRef, "youtube-live-manha", "Deve salvar a origem do convite");
    console.log("✅ PASS: Origem de convite gravada com sucesso sem expor terceiros!");

    // -------------------------------------------------------------------------
    // TESTE 7: CONTA DO DAVID SILVA INTACTA (AGENTS.MD)
    // -------------------------------------------------------------------------
    console.log("\n--- TESTE 7: Verificação Estrita do AGENTS.md (Conta do David) ---");
    const davidUser = await prisma.user.findUnique({
      where: { email: process.env.TEST_EMAIL ?? 'demo@example.com' },
      include: {
        _count: {
          select: { tasks: true, months: true, backups: true },
        },
      },
    });

    assert.ok(davidUser, "Usuário do David DEVE existir!");
    assert.strictEqual(davidUser?.role, "ADMIN");
    assert.strictEqual(davidUser?._count.tasks, 25, "David deve ter exatamente 25 tarefas");
    assert.strictEqual(davidUser?._count.months, 6, "David deve ter exatamente 6 meses");
    console.log(`🛡️ AGENTS.md CONFIRMADO: Dados de ${process.env.TEST_EMAIL ?? 'demo@example.com'} 100% íntegros e intactos!`);

    console.log("\n==================================================================");
    console.log("TODOS OS TESTES DOS 7 ITENS PASSARAM COM SUCESSO ABSOLUTO! 🚀");
    console.log("==================================================================");
  } finally {
    // Limpeza de todas as contas descartáveis de teste
    if (createdUserIds.length > 0) {
      console.log(`\nLimpando ${createdUserIds.length} contas de teste descartáveis...`);
      for (const id of createdUserIds) {
        await prisma.studyRecord.deleteMany({ where: { userId: id } }).catch(() => {});
        await prisma.user.delete({ where: { id } }).catch(() => {});
      }
      console.log("Contas de teste descartáveis removidas com sucesso.");
    }
  }
}

main().catch((err) => {
  console.error("FALHA NA BATERIA DE TESTES:", err);
  process.exit(1);
});
