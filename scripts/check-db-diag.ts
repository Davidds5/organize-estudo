import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("=== DIAGNÓSTICO DO BANCO DE DADOS (SOMENTE SELECT) ===");
  
  // 1. Listar todos os usuários
  const users = await prisma.user.findMany({
    select: {
      id: true,
      email: true,
      name: true,
      displayName: true,
      role: true,
      status: true,
      baseDays: true,
      targetDays: true,
      createdAt: true,
      updatedAt: true,
      _count: {
        select: {
          studyRecords: true,
          tasks: true,
          months: true,
        },
      },
    },
  });

  console.log("\n--- USUÁRIOS ENCONTRADOS ---");
  for (const u of users) {
    console.log(`\nUser ID: ${u.id}`);
    console.log(`Email: ${u.email}`);
    console.log(`Name / Display: ${u.name} / ${u.displayName}`);
    console.log(`Role / Status: ${u.role} / ${u.status}`);
    console.log(`BaseDays: ${u.baseDays}`);
    console.log(`Criado em: ${u.createdAt}`);
    console.log(`Atualizado em: ${u.updatedAt}`);
    console.log(`Contagens -> Records: ${u._count.studyRecords} | Tasks: ${u._count.tasks} | Months: ${u._count.months}`);

    // Subtasks count
    const subtaskCount = await prisma.studySubtask.count({
      where: { task: { userId: u.id } },
    });
    console.log(`Subtasks: ${subtaskCount}`);

    // Registros recentes
    const recentRecords = await prisma.studyRecord.findMany({
      where: { userId: u.id },
      orderBy: { createdAt: "desc" },
      take: 5,
    });
    console.log(`Últimos registros:`, recentRecords);

    // Módulos
    const months = await prisma.studyMonth.findMany({
      where: { userId: u.id },
      orderBy: { month: "asc" },
    });
    console.log(`Módulos (${months.length}):`, months.map(m => ({ month: m.month, title: m.title, userEdited: m.userEdited, updatedAt: m.updatedAt })));

    // Tarefas editadas pelo usuário ou com horas gastas
    const editedTasks = await prisma.studyTask.findMany({
      where: {
        userId: u.id,
        OR: [
          { userEdited: true },
          { spentHours: { gt: 0 } },
          { status: { not: "pending" } },
        ],
      },
      take: 10,
    });
    console.log(`Tarefas editadas/concluídas (${editedTasks.length}):`, editedTasks.map(t => ({
      id: t.id,
      title: t.title,
      status: t.status,
      spentHours: t.spentHours,
      userEdited: t.userEdited,
      updatedAt: t.updatedAt
    })));
  }

  // 2. Verificar se existem registros órfãos ou outros usuários
  const totalRecordsAll = await prisma.studyRecord.count();
  const totalTasksAll = await prisma.studyTask.count();
  const totalMonthsAll = await prisma.studyMonth.count();
  console.log(`\nTOTAIS GLOBAIS NO BANCO: Records: ${totalRecordsAll} | Tasks: ${totalTasksAll} | Months: ${totalMonthsAll}`);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
