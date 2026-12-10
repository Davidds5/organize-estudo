import { prisma } from "../src/lib/prisma";
import { hashPassword } from "../src/lib/auth";
import { DEFAULT_MONTH_MODULES, DEFAULT_TASKS_SEED } from "../src/lib/default-curriculum";

async function main() {
  console.log("\n=======================================================");
  console.log("👑 CRIANDO CONTA MASTER ADMINISTRADOR DO DAVID");
  console.log("=======================================================\n");

  const email = process.env.TEST_EMAIL ?? 'demo@example.com';
  const rawPassword = "ClovinAdmin2026!";

  // 1. Limpa conta existente com todas as relações em cascata
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    await prisma.user.delete({ where: { email } });
    console.log("ℹ️  Conta anterior limpa.");
  }

  const passwordHash = await hashPassword(rawPassword);

  // 2. Cria o usuário Master Admin
  const user = await prisma.user.create({
    data: {
      name: "David",
      displayName: "Clovin",
      email,
      passwordHash,
      timezone: "America/Sao_Paulo",
      role: "ADMIN",
      status: "ACTIVE",
      baseDays: 26,
      targetDays: 180,
      showInRanking: false,
      tokenVersion: 1,
    },
  });
  console.log(`👤 Usuário criado no banco: ${user.name} (${user.email})`);

  // 3. Cria os 6 meses padrão
  console.log("📅 Criando os 6 módulos do plano mestre...");
  for (const m of DEFAULT_MONTH_MODULES) {
    await prisma.studyMonth.create({
      data: {
        userId: user.id,
        month: m.month,
        title: m.title,
        subtitle: m.subtitle,
        weeks: m.weeks,
        focus: m.focus,
        milestone: m.milestone,
      },
    });
  }

  // 4. Cria as 30 aulas da trilha zeradas
  console.log("📚 Criando as 30 aulas estruturadas...");
  for (const t of DEFAULT_TASKS_SEED) {
    await prisma.studyTask.create({
      data: {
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
        subtasks: t.subtasks?.length
          ? {
              create: t.subtasks.map((st) => ({
                title: st.title,
                completed: false,
              })),
            }
          : undefined,
      },
    });
  }

  const monthsCount = await prisma.studyMonth.count({ where: { userId: user.id } });
  const tasksCount = await prisma.studyTask.count({ where: { userId: user.id } });

  console.log(`\n=======================================================`);
  console.log(`🎉 CONTA MASTER PRONTA PARA USO IMEDIATO!`);
  console.log(`=======================================================`);
  console.log(`👤 Nome: ${user.name}`);
  console.log(`🏷️  Apelido: ${user.displayName}`);
  console.log(`📧 E-mail: ${user.email}`);
  console.log(`🔑 Senha Master: ${rawPassword}`);
  console.log(`👑 Acesso: ${user.role} (Master Dashboard liberado)`);
  console.log(`📈 Placar inicial: ${user.baseDays}/180 dias (14.4%)`);
  console.log(`📅 Módulos: ${monthsCount} meses`);
  console.log(`📝 Aulas zeradas: ${tasksCount} aulas prontas para preencher`);
  console.log(`=======================================================\n`);
}

main()
  .catch((err) => {
    console.error("Erro ao criar conta admin:", err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
