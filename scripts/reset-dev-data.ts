import fs from "fs";
import path from "path";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  // SEC-05: Bloqueio estrito de execução em ambiente de produção
  if (process.env.NODE_ENV === "production" && process.env.ALLOW_PROD_RESET !== "true") {
    console.error("\n❌ ERRO CRÍTICO DE SEGURANÇA: Script destrutivo bloqueado em PRODUÇÃO!");
    console.error("Para executar em produção, você DEVE definir explicitamente ALLOW_PROD_RESET=true.\n");
    process.exit(1);
  }

  const isConfirmed = process.argv.includes("--confirm");

  if (!isConfirmed) {
    console.log("\n=======================================================");
    console.log("⚠️  AVISO DE SEGURANÇA: RESET DE DADOS DE TESTE");
    console.log("=======================================================");
    console.log("Este script irá:");
    console.log("1. Gerar um backup JSON integral do banco de dados em backups/");
    console.log("2. Apagar todos os registros de estudo fake e horas de teste");
    console.log("3. Resetar as 30 tarefas da trilha para 'pending' com 0 horas");
    console.log("4. Configurar a conta ds2945294@gmail.com como ADMIN com baseDays: 26");
    console.log("5. Remover quaisquer usuários fictícios de teste\n");
    console.log("Para confirmar e executar a limpeza, passe o argumento --confirm:");
    console.log("👉 npx tsx scripts/reset-dev-data.ts --confirm\n");
    process.exit(1);
  }

  console.log("\n🚀 Iniciando reset seguro de dados de teste...\n");

  // 1. Exportar Backup JSON Integral
  const backupsDir = path.join(process.cwd(), "backups");
  if (!fs.existsSync(backupsDir)) {
    fs.mkdirSync(backupsDir, { recursive: true });
  }

  console.log("📦 Coletando dados para backup...");
  const [allUsers, allRecords, allTasks, allMonths] = await Promise.all([
    prisma.user.findMany(),
    prisma.studyRecord.findMany(),
    prisma.studyTask.findMany({ include: { subtasks: true } }),
    prisma.studyMonth.findMany(),
  ]);

  const backupData = {
    timestamp: new Date().toISOString(),
    usersCount: allUsers.length,
    recordsCount: allRecords.length,
    tasksCount: allTasks.length,
    users: allUsers,
    records: allRecords,
    tasks: allTasks,
    months: allMonths,
  };

  const backupFileName = `backup-before-reset-${Date.now()}.json`;
  const backupFilePath = path.join(backupsDir, backupFileName);
  fs.writeFileSync(backupFilePath, JSON.stringify(backupData, null, 2), "utf-8");
  console.log(`✅ Backup integral salvo com sucesso em: ${backupFilePath}\n`);

  // 2. Localizar usuário principal (David)
  const targetEmail = process.env.ADMIN_EMAIL || "ds2945294@gmail.com";
  const user = await prisma.user.findUnique({
    where: { email: targetEmail },
  });

  if (user) {
    console.log(`👤 Usuário encontrado: ${user.name} (${user.email})`);

    // Apagar registros de estudo fake da conta
    const deletedRecords = await prisma.studyRecord.deleteMany({
      where: { userId: user.id },
    });
    console.log(`🗑️  Registros de estudo removidos: ${deletedRecords.count}`);

    // Resetar tarefas para pendente com 0 horas
    const updatedTasks = await prisma.studyTask.updateMany({
      where: { userId: user.id },
      data: {
        status: "pending",
        spentHours: 0,
        notes: null,
        completedAt: null,
      },
    });
    console.log(`🔄 Tarefas resetadas para 'pending' (0 horas gastas): ${updatedTasks.count}`);

    // Resetar subtarefas
    const updatedSubtasks = await prisma.studySubtask.updateMany({
      where: {
        task: {
          userId: user.id,
        },
      },
      data: {
        completed: false,
      },
    });
    console.log(`🔄 Subtarefas resetadas para não concluídas: ${updatedSubtasks.count}`);

    // Atualizar perfil para ADMIN com baseDays: 26 e status ativo
    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: {
        role: "ADMIN",
        status: "ACTIVE",
        baseDays: 26,
        targetDays: 180,
        migratedAt: null,
      },
    });
    console.log(`👑 Usuário promovido a ADMIN com baseDays = ${updatedUser.baseDays}`);
  } else {
    console.log(`ℹ️  Usuário ${targetEmail} ainda não existe no banco. Será criado como ADMIN no primeiro cadastro.`);
  }

  // 3. Remover usuários de teste fictícios (se houver algum)
  const deletedTestUsers = await prisma.user.deleteMany({
    where: {
      email: {
        in: [
          "lucas@clovin.dev",
          "mateus@clovin.dev",
          "rodrigo@clovin.dev",
          "camila@clovin.dev",
          "teste@teste.com",
        ],
      },
    },
  });
  if (deletedTestUsers.count > 0) {
    console.log(`🗑️  Usuários de teste removidos: ${deletedTestUsers.count}`);
  }

  console.log("\n=======================================================");
  console.log("🎉 RESET CONCLUÍDO COM SUCESSO!");
  console.log("=======================================================");
  console.log("- Histórico de estudos: 0 registros (conta zerada)");
  console.log("- Tarefas da trilha: 30 aulas mantidas como 'pending'");
  console.log("- Placar da jornada: 26 dias base + 0 dias registrados = 26/180");
  console.log(`- Papel de acesso: ADMIN (${targetEmail})`);
  console.log(`- Arquivo de backup preservado: backups/${backupFileName}`);
  console.log("=======================================================\n");
}

main()
  .catch((err) => {
    console.error("❌ Erro durante o reset:", err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

