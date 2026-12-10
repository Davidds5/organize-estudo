import { prisma } from '../src/lib/prisma';
import fs from 'fs';
import path from 'path';

async function main() {
  console.log('--- 1. DADOS DO USUÁRIO DAVID ---');
  const david = await prisma.user.findUnique({
    where: { email: process.env.TEST_EMAIL ?? 'demo@example.com' },
  });
  console.log('David FULL:', david);

  console.log('\n--- 2. ADMIN LOGS DO DAVID ---');
  const logs = await prisma.adminLog.findMany({
    where: { targetId: david?.id },
    orderBy: { createdAt: 'desc' },
  });
  console.log('Logs para targetUserId de David:', logs);

  console.log('\n--- 3. TODOS OS ADMIN LOGS RECENTES ---');
  const allLogs = await prisma.adminLog.findMany({
    take: 20,
    orderBy: { createdAt: 'desc' },
  });
  console.log('Total de admin logs:', allLogs.length);
  allLogs.forEach((l) => console.log(`[${l.createdAt.toISOString()}] ${l.action} - ${l.details}`));

  console.log('\n--- 4. BUSCA NOS BACKUPS JSON EXISTENTES ---');
  const backupDir = path.join(process.cwd(), 'backups');
  if (fs.existsSync(backupDir)) {
    const files = fs.readdirSync(backupDir).filter((f) => f.endsWith('.json'));
    for (const f of files) {
      try {
        const content = JSON.parse(fs.readFileSync(path.join(backupDir, f), 'utf-8'));
        const u = content.user || content.users?.find?.((x: any) => x.email === (process.env.TEST_EMAIL ?? 'demo@example.com'));
        if (u) {
          console.log(`Backup: ${f} -> showInRanking: ${u.showInRanking}, updatedAt: ${u.updatedAt}`);
        }
      } catch (e) {
        // ignore
      }
    }
  }
}

main().catch(console.error).finally(() => prisma.$disconnect());
