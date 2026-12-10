import fs from "fs";
import path from "path";
import { PrismaClient } from "@prisma/client";
import { assertSafeDatabaseUrl } from "./db-guard";

const prisma = new PrismaClient();

async function main() {
  console.log("\n=======================================================");
  console.log("🧹 LIMPEZA COMPLETA DO BANCO PARA NOVO CADASTRO");
  console.log("=======================================================\n");

  // Trava de segurança robusta: checa host de produção e exige ALLOW_PROD_RESET
  assertSafeDatabaseUrl();

  // 1. Fazer backup prévio de segurança
  const backupsDir = path.join(process.cwd(), "backups");
  if (!fs.existsSync(backupsDir)) {
    fs.mkdirSync(backupsDir, { recursive: true });
  }

  const [users, records, tasks, months] = await Promise.all([
    prisma.user.findMany(),
    prisma.studyRecord.findMany(),
    prisma.studyTask.findMany(),
    prisma.studyMonth.findMany(),
  ]);

  const backupPath = path.join(backupsDir, `backup-before-wipe-${Date.now()}.json`);
  fs.writeFileSync(backupPath, JSON.stringify({ users, records, tasks, months }, null, 2), "utf-8");
  console.log(`📦 Backup preventivo salvo em: ${backupPath}`);

  // 2. Apagar todas as tabelas em cascata
  console.log("🗑️  Apagando registros, aulas, logs, rate limits e usuários...");

  await prisma.$transaction([
    prisma.studyRecord.deleteMany(),
    prisma.studySubtask.deleteMany(),
    prisma.studyTask.deleteMany(),
    prisma.studyMonth.deleteMany(),
    prisma.rankingReport.deleteMany(),
    prisma.adminLog.deleteMany(),
    prisma.passwordResetToken.deleteMany(),
    prisma.rateLimitBucket.deleteMany(),
    prisma.user.deleteMany(),
  ]);

  const userCount = await prisma.user.count();
  console.log(`✅ Banco de dados completamente zerado! Total de usuários: ${userCount}`);
  console.log("\n=======================================================");
  console.log("🎉 PRONTO PARA O NOVO CADASTRO!");
  console.log("=======================================================");
  console.log("Agora você pode voltar para a tela de Cadastro (/cadastro),");
  console.log(`digitar seu e-mail (${process.env.TEST_EMAIL ?? 'demo@example.com'}), seu apelido (Clovin)`);
  console.log("e a NOVA SENHA que você desejar!");
  console.log("O sistema criará sua conta como ADMIN automaticamente com baseDays = 26.");
  console.log("=======================================================\n");
}

main()
  .catch((e) => {
    console.error("Erro ao resetar banco:", e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

