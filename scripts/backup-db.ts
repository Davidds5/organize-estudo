import { PrismaClient } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';

const prisma = new PrismaClient();

async function backup() {
  console.log('--- INICIANDO BACKUP AUTOMÁTICO EM JSON DO BANCO DE DADOS ---');
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupDir = path.join(process.cwd(), 'backups');
  if (!fs.existsSync(backupDir)) {
    fs.mkdirSync(backupDir, { recursive: true });
  }

  const users = await prisma.user.findMany({
    include: {
      studyRecords: true,
      tasks: { include: { subtasks: true } },
      months: true,
    },
  });

  const adminLogs = await prisma.adminLog.findMany();
  const rankingReports = await prisma.rankingReport.findMany();

  const backupData = {
    exportedAt: new Date().toISOString(),
    totalUsers: users.length,
    users,
    adminLogs,
    rankingReports,
  };

  const filePath = path.join(backupDir, `backup-db-${timestamp}.json`);
  fs.writeFileSync(filePath, JSON.stringify(backupData, null, 2), 'utf-8');

  console.log(`✅ Backup gerado com sucesso em: ${filePath}`);
  console.log(`Usuários com backup completo: ${users.length}`);
  for (const u of users) {
    console.log(`- Usuário: ${u.email} | Módulos: ${u.months.length} | Tarefas: ${u.tasks.length} | Registros: ${u.studyRecords.length}`);
  }

  await prisma.$disconnect();
}

backup().catch((err) => {
  console.error('Erro ao gerar backup:', err);
  process.exit(1);
});

