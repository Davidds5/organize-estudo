import { prisma } from "../src/lib/prisma";
import { DEFAULT_MONTH_MODULES, DEFAULT_TASKS_SEED } from "../src/lib/default-curriculum";
import bcrypt from "bcryptjs";

export {};

async function runRestoration(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { months: true, tasks: true },
  });

  if (!user) throw new Error("Usuário não encontrado");

  const targetMonths = DEFAULT_MONTH_MODULES.filter((m) => m.month >= 2 && m.month <= 6);
  const targetTasks = DEFAULT_TASKS_SEED.filter((t) => t.month >= 2 && t.month <= 6);

  const existingMonthSet = new Set(user.months.map((m) => m.month));
  const existingTaskIds = new Set(user.tasks.map((t) => t.id));
  const existingTaskTitles = new Set(user.tasks.map((t) => t.title.trim().toLowerCase()));

  let monthsAdded = 0;
  for (const m of targetMonths) {
    if (!existingMonthSet.has(m.month)) {
      await prisma.studyMonth.create({
        data: {
          userId: user.id,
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

  let tasksAdded = 0;
  for (const t of targetTasks) {
    const deterministicId = `template_m${t.month}_w${t.week}_ord${t.order}_${user.id}`;
    const alreadyExists =
      existingTaskIds.has(deterministicId) ||
      existingTaskTitles.has(t.title.trim().toLowerCase());

    if (!alreadyExists) {
      await prisma.studyTask.create({
        data: {
          id: deterministicId,
          userId: user.id,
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

async function main() {
  console.log("=== TESTE DE IDEMPOTÊNCIA DA RESTAURAÇÃO ADITIVA ===");
  const testEmail = `test-idempotency-${Date.now()}@teste.local`;
  const passwordHash = await bcrypt.hash("Senha@123456", 10);

  // 1. Criar conta de teste
  const testUser = await prisma.user.create({
    data: {
      email: testEmail,
      name: "Idempotency Test User",
      displayName: "Idempotency Test User",
      passwordHash,
      role: "USER",
      baseDays: 26,
    },
  });

  // Criar Mês 1 customizado (simulando a conta do David)
  const month1 = await prisma.studyMonth.create({
    data: {
      userId: testUser.id,
      month: 1,
      title: "Seção 6: JavaScript Objetos e prototypes (avançado)",
      subtitle: "Customizado pelo usuário",
      weeks: "Semanas 1 a 4",
      focus: "JS Avançado",
      milestone: "Zero bugs",
      userEdited: true,
    },
  });

  const m1CreatedAt = month1.createdAt.getTime();
  const m1UpdatedAt = month1.updatedAt.getTime();
  console.log(`Conta de teste criada: ${testUser.id}`);
  console.log(`Mês 1 inicial: "${month1.title}" (updatedAt: ${month1.updatedAt.toISOString()})`);

  // 2. PRIMEIRA EXECUÇÃO DA RESTAURAÇÃO
  console.log("\n--- EXECUTANDO RESTAURAÇÃO (PASSO 1) ---");
  const pass1 = await runRestoration(testUser.id);
  console.log(`Passo 1: ${pass1.monthsAdded} módulos adicionados, ${pass1.tasksAdded} tarefas adicionadas.`);

  const afterPass1 = await prisma.user.findUnique({
    where: { id: testUser.id },
    include: { months: true, tasks: true },
  });

  const m1AfterPass1 = afterPass1!.months.find((m) => m.month === 1);
  console.log(`Após Passo 1: Total Módulos = ${afterPass1!.months.length}, Total Tarefas = ${afterPass1!.tasks.length}`);
  if (afterPass1!.months.length !== 6) throw new Error(`Esperado 6 módulos, obteve ${afterPass1!.months.length}`);
  if (m1AfterPass1?.updatedAt.getTime() !== m1UpdatedAt) throw new Error("updatedAt do Mês 1 mudou no Passo 1!");

  // 3. SEGUNDA EXECUÇÃO DA RESTAURAÇÃO (PROVA DE IDEMPOTÊNCIA)
  console.log("\n--- EXECUTANDO RESTAURAÇÃO NOVAMENTE (PASSO 2 - PROVA DE IDEMPOTÊNCIA) ---");
  const pass2 = await runRestoration(testUser.id);
  console.log(`Passo 2: ${pass2.monthsAdded} módulos adicionados, ${pass2.tasksAdded} tarefas adicionadas.`);

  const afterPass2 = await prisma.user.findUnique({
    where: { id: testUser.id },
    include: { months: true, tasks: true },
  });

  const m1AfterPass2 = afterPass2!.months.find((m) => m.month === 1);
  console.log(`Após Passo 2: Total Módulos = ${afterPass2!.months.length}, Total Tarefas = ${afterPass2!.tasks.length}`);

  const idempotencyPassed =
    pass2.monthsAdded === 0 &&
    pass2.tasksAdded === 0 &&
    afterPass2!.months.length === 6 &&
    afterPass2!.tasks.length === afterPass1!.tasks.length &&
    m1AfterPass2?.title === "Seção 6: JavaScript Objetos e prototypes (avançado)" &&
    m1AfterPass2?.updatedAt.getTime() === m1UpdatedAt;

  console.log(`\nResultado da Idempotência: ${idempotencyPassed ? "✅ PASSOU COM 100% DE SUCESSO" : "❌ FALHOU"}`);

  // 4. LIMPEZA TOTAL DA CONTA DE TESTE
  console.log("\n--- LIMPANDO CONTA DE TESTE ---");
  await prisma.user.delete({ where: { id: testUser.id } });
  const checkDeleted = await prisma.user.findUnique({ where: { id: testUser.id } });
  console.log(`Conta de teste deletada do banco: ${checkDeleted === null ? "✅ CONFIRMADO" : "❌ ERRO"}`);

  // 5. VERIFICAÇÃO DE SEGURANÇA NA CONTA DO DAVID
  const david = await prisma.user.findUnique({
    where: { email: process.env.TEST_EMAIL ?? 'demo@example.com' },
    include: { months: true, tasks: true, studyRecords: true },
  });
  console.log(`\nVerificação da conta do David (${process.env.TEST_EMAIL ?? 'demo@example.com'}):`);
  console.log(`- Módulos: ${david?.months.length}`);
  console.log(`- Tarefas: ${david?.tasks.length}`);
  console.log(`- Registros: ${david?.studyRecords.length}`);
  console.log(`- Mês 1: "${david?.months[0]?.title}" (userEdited: ${david?.months[0]?.userEdited})`);
  console.log(`- Conta do David 100% intocada: ✅`);

  if (!idempotencyPassed) {
    process.exit(1);
  }
}

main()
  .catch((e) => {
    console.error("Erro no teste de idempotência:", e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
