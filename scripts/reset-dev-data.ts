import fs from "fs";
import path from "path";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("\n🔒 VERIFICAÇÃO DE SEGURANÇA E PROTEÇÃO DE DADOS...");

  // 1. Bloqueio absoluto se NODE_ENV for production
  if (process.env.NODE_ENV === "production") {
    console.error("\n❌ ERRO CRÍTICO DE SEGURANÇA: Script permanentemente bloqueado em ambiente de PRODUÇÃO!");
    console.error("REGRA ABSOLUTA: Nenhum script de reset pode ser executado em produção.\n");
    process.exit(1);
  }

  // 2. Bloqueio absoluto se a DATABASE_URL apontar para banco de produção / nuvem
  const dbUrl = process.env.DATABASE_URL || "";
  const isCloudOrProdDb =
    dbUrl.includes("neon.tech") ||
    dbUrl.includes("aws") ||
    dbUrl.includes("prod") ||
    dbUrl.includes("pooler");

  if (isCloudOrProdDb) {
    console.error("\n❌ ERRO CRÍTICO DE SEGURANÇA: A DATABASE_URL aponta para o banco de dados em NUVEM/PRODUÇÃO!");
    console.error("REGRA ABSOLUTA: Este script de reset só pode ser executado em localhost/sqlite/docker local isolado.");
    console.error("Host detectado como banco de produção/nuvem. Execução abortada imediatamente.\n");
    process.exit(1);
  }

  // 3. Exigência do parâmetro explícito --confirm
  const isConfirmed = process.argv.includes("--confirm");
  if (!isConfirmed) {
    console.log("\n=======================================================");
    console.log("⚠️  AVISO DE SEGURANÇA: RESET DE DADOS DE TESTE");
    console.log("=======================================================");
    console.log("Para confirmar e executar em ambiente puramente local, passe o argumento --confirm:");
    console.log("👉 npx tsx scripts/reset-dev-data.ts --confirm\n");
    process.exit(1);
  }

  // 4. Bloqueio se houver registros reais de estudo
  const realRecordsCount = await prisma.studyRecord.count();
  if (realRecordsCount > 0 && !process.argv.includes("--force-dev-only")) {
    console.error(`\n❌ ERRO CRÍTICO: Existem ${realRecordsCount} registros reais de estudo no banco!`);
    console.error("REGRA ABSOLUTA: Nunca apagar estudos reais do usuário. Execução cancelada.\n");
    process.exit(1);
  }

  console.log("\n🚀 Iniciando reset seguro exclusivo para ambiente de desenvolvimento local...\n");

  // 5. Exportar Backup JSON Integral OBRIGATÓRIO antes de qualquer operação
  const backupsDir = path.join(process.cwd(), "backups");
  if (!fs.existsSync(backupsDir)) {
    fs.mkdirSync(backupsDir, { recursive: true });
  }

  console.log("📦 Coletando dados para backup preventivo obrigatório...");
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

  // 6. Localizar usuário principal
  const targetEmail = process.env.ADMIN_EMAIL || "ds2945294@gmail.com";
  const user = await prisma.user.findUnique({
    where: { email: targetEmail },
  });

  if (user) {
    console.log(`👤 Usuário localizado: ${user.name} (${user.email})`);

    const deletedRecords = await prisma.studyRecord.deleteMany({
      where: { userId: user.id },
    });
    console.log(`🗑️  Registros de teste removidos: ${deletedRecords.count}`);

    // Só reseta tarefas que NÃO foram editadas pelo usuário
    const updatedTasks = await prisma.studyTask.updateMany({
      where: { userId: user.id, userEdited: false },
      data: {
        status: "pending",
        spentHours: 0,
        notes: null,
        completedAt: null,
      },
    });
    console.log(`🔄 Tarefas não-editadas resetadas para 'pending': ${updatedTasks.count}`);
  }

  console.log("\n=======================================================");
  console.log("🎉 OPERAÇÃO LOCAL CONCLUÍDA COM SUCESSO!");
  console.log(`- Arquivo de backup preservado: backups/${backupFileName}`);
  console.log("=======================================================\n");
}

main()
  .catch((err) => {
    console.error("❌ Erro durante a execução:", err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
