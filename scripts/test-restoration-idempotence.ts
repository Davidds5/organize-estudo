import { prisma } from "../src/lib/prisma";
import { DEFAULT_MONTH_MODULES, DEFAULT_TASKS_SEED } from "../src/lib/default-curriculum";
import bcrypt from "bcryptjs";

export async function restoreCurriculumAdditive(
  userId: string,
  options: { onlyMonths2To6: boolean }
) {
  const targetMonths = options.onlyMonths2To6
    ? DEFAULT_MONTH_MODULES.filter((m) => m.month >= 2 && m.month <= 6)
    : DEFAULT_MONTH_MODULES;

  const targetTasks = options.onlyMonths2To6
    ? DEFAULT_TASKS_SEED.filter((t) => t.month >= 2 && t.month <= 6)
    : DEFAULT_TASKS_SEED;

  // 1. Verificar meses existentes
  const existingMonths = await prisma.studyMonth.findMany({
    where: { userId },
  });
  const existingMonthSet = new Set(existingMonths.map((m) => m.month));

  let monthsAdded = 0;
  for (const m of targetMonths) {
    if (!existingMonthSet.has(m.month)) {
      await prisma.studyMonth.create({
        data: {
          userId,
          month: m.month,
          title: m.title,
          subtitle: m.subtitle,
          weeks: m.weeks,
          focus: m.focus,
          milestone: m.milestone,
          userEdited: false,
        },
      });
      monthsAdded++;
    }
  }

  // 2. Verificar tarefas existentes
  const existingTasks = await prisma.studyTask.findMany({
    where: { userId },
  });
  const existingTaskIds = new Set(existingTasks.map((t) => t.id));
  const existingTaskTitles = new Set(existingTasks.map((t) => t.title.trim().toLowerCase()));

  let tasksAdded = 0;
  for (const t of targetTasks) {
    const deterministicId = `template_m${t.month}_w${t.week}_ord${t.order}_${userId}`;
    const alreadyExists =
      existingTaskIds.has(deterministicId) ||
      existingTaskTitles.has(t.title.trim().toLowerCase());

    if (!alreadyExists) {
      await prisma.studyTask.create({
        data: {
          id: deterministicId,
          userId,
          month: t.month,
          week: t.week,
          category: t.category,
          title: t.title,
          description: t.description,
          status: "pending",
          order: t.order,
          estimatedHours: t.estimatedHours,
          spentHours: 0,
          isCustom: false,
          userEdited: false,
          subtasks:
            t.subtasks && t.subtasks.length > 0
              ? {
                  create: t.subtasks.map((st) => ({
                    title: st.title,
                    completed: false,
                  })),
                }
              : undefined,
        },
      });
      tasksAdded++;
    }
  }

  return { monthsAdded, tasksAdded };
}

async function runTest() {
  console.log("=== TESTE DE IDEMPOTÊNCIA EM CONTA DESCARTÁVEL ===");
  const testEmail = `test-idemp-${Date.now()}@test.com`;
  const passwordHash = await bcrypt.hash("TestPass123!", 10);

  // 1. Criar conta descartável com Month 1 editado
  const testUser = await prisma.user.create({
    data: {
      name: "Teste Idempotencia",
      displayName: "TestIdemp",
      email: testEmail,
      passwordHash,
      role: "USER",
      baseDays: 10,
    },
  });

  const m1 = await prisma.studyMonth.create({
    data: {
      userId: testUser.id,
      month: 1,
      title: "Mês 1 Customizado do Teste",
      userEdited: true,
    },
  });

  console.log("Usuário de teste criado:", testUser.id, testUser.email);
  console.log("Mês 1 inicial criado:", m1.title, "updatedAt:", m1.updatedAt.toISOString());

  // 2. Primeira Execução
  console.log("\n--- EXECUTANDO RESTAURAÇÃO ADITIVA (EXECUÇÃO 1) ---");
  const res1 = await restoreCurriculumAdditive(testUser.id, { onlyMonths2To6: true });
  console.log("Resultado Execução 1:", res1);

  const monthsAfterRun1 = await prisma.studyMonth.findMany({
    where: { userId: testUser.id },
    orderBy: { month: "asc" },
  });
  const tasksAfterRun1 = await prisma.studyTask.findMany({
    where: { userId: testUser.id },
  });
  const m1AfterRun1 = monthsAfterRun1.find((m) => m.month === 1);

  console.log(`Pós-Execução 1 -> Meses: ${monthsAfterRun1.length} | Tarefas: ${tasksAfterRun1.length}`);
  console.log(`Mês 1 -> Título: "${m1AfterRun1?.title}" | userEdited: ${m1AfterRun1?.userEdited} | updatedAt idêntico: ${m1AfterRun1?.updatedAt.getTime() === m1.updatedAt.getTime()}`);

  // 3. Segunda Execução (Idempotência)
  console.log("\n--- EXECUTANDO RESTAURAÇÃO ADITIVA (EXECUÇÃO 2 - IDEMPOTÊNCIA) ---");
  const res2 = await restoreCurriculumAdditive(testUser.id, { onlyMonths2To6: true });
  console.log("Resultado Execução 2:", res2);

  const monthsAfterRun2 = await prisma.studyMonth.findMany({
    where: { userId: testUser.id },
    orderBy: { month: "asc" },
  });
  const tasksAfterRun2 = await prisma.studyTask.findMany({
    where: { userId: testUser.id },
  });
  const m1AfterRun2 = monthsAfterRun2.find((m) => m.month === 1);

  console.log(`Pós-Execução 2 -> Meses: ${monthsAfterRun2.length} | Tarefas: ${tasksAfterRun2.length}`);
  console.log(`Mês 1 -> Título: "${m1AfterRun2?.title}" | userEdited: ${m1AfterRun2?.userEdited} | updatedAt idêntico: ${m1AfterRun2?.updatedAt.getTime() === m1.updatedAt.getTime()}`);

  const assertMonths = monthsAfterRun1.length === monthsAfterRun2.length && monthsAfterRun2.length === 6;
  const assertTasks = tasksAfterRun1.length === tasksAfterRun2.length && tasksAfterRun2.length === 23;
  const assertRun2Zero = res2.monthsAdded === 0 && res2.tasksAdded === 0;
  const assertM1Untouched = m1AfterRun2?.updatedAt.getTime() === m1.updatedAt.getTime();

  console.log("\n--- VERIFICAÇÃO DE IDEMPOTÊNCIA ---");
  console.log(`Meses idênticos (6): ${assertMonths ? "✅ PASS" : "❌ FAIL"}`);
  console.log(`Tarefas idênticas (23): ${assertTasks ? "✅ PASS" : "❌ FAIL"}`);
  console.log(`Execução 2 adicionou exatamente 0 itens: ${assertRun2Zero ? "✅ PASS" : "❌ FAIL"}`);
  console.log(`Mês 1 não sofreu update: ${assertM1Untouched ? "✅ PASS" : "❌ FAIL"}`);

  // 4. Limpeza rigorosa da conta descartável
  console.log("\n--- LIMPEZA DA CONTA DESCARTÁVEL ---");
  await prisma.studySubtask.deleteMany({ where: { task: { userId: testUser.id } } });
  await prisma.studyTask.deleteMany({ where: { userId: testUser.id } });
  await prisma.studyMonth.deleteMany({ where: { userId: testUser.id } });
  await prisma.user.delete({ where: { id: testUser.id } });

  const checkDeleted = await prisma.user.findUnique({ where: { id: testUser.id } });
  console.log(`Conta descartável removida do banco: ${checkDeleted === null ? "✅ CONFIRMADO" : "❌ ERRO"}`);
}

runTest()
  .catch(console.error)
  .finally(() => prisma.$disconnect());

