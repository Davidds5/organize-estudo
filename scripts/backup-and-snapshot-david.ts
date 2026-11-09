import { PrismaClient } from '@prisma/client';
import fs from 'fs';
import path from 'path';

const prisma = new PrismaClient();

async function backupAndSnapshot() {
  const email = 'ds2945294@gmail.com';
  console.log(`Buscando dados de ${email}...`);

  const user = await prisma.user.findUnique({
    where: { email },
    include: {
      tasks: {
        include: {
          subtasks: true,
        },
      },
      months: true,
      studyRecords: true,
      backups: true,
      preference: true,
    },
  });

  if (!user) {
    throw new Error(`Usuário ${email} não encontrado no banco!`);
  }

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupDir = path.join(process.cwd(), 'backups');
  if (!fs.existsSync(backupDir)) {
    fs.mkdirSync(backupDir, { recursive: true });
  }

  const backupFilePath = path.join(backupDir, `backup-david-ds2945294-pre-agenda-${timestamp}.json`);
  const snapshot = {
    userId: user.id,
    email: user.email,
    displayName: user.displayName,
    role: user.role,
    baseDays: user.baseDays,
    targetDays: user.targetDays,
    dailyTargetHours: user.dailyTargetHours,
    dailyOffTargetHours: user.dailyOffTargetHours,
    tokenVersion: user.tokenVersion,
    totalTasks: user.tasks.length,
    totalMonths: user.months.length,
    totalStudyRecords: user.studyRecords.length,
    tasksMonth1: user.tasks.filter((t) => t.month === 1).map((t) => ({
      id: t.id,
      title: t.title,
      spentHours: t.spentHours,
      status: t.status,
      userEdited: t.userEdited,
      isCustom: t.isCustom,
      createdAt: t.createdAt,
    })),
    createdAt: new Date().toISOString(),
  };

  const fullData = {
    user,
    snapshot,
  };

  fs.writeFileSync(backupFilePath, JSON.stringify(fullData, null, 2), 'utf-8');
  console.log(`[SUCESSO] Backup JSON salvo em: ${backupFilePath}`);
  console.log('SNAPSHOT DE SEGURANÇA:');
  console.log(JSON.stringify(snapshot, null, 2));

  return snapshot;
}

backupAndSnapshot()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('Erro no backup:', err);
    process.exit(1);
  });
