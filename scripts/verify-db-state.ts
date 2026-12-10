import { prisma } from '../src/lib/prisma';

async function check() {
  console.log('--- 1. VERIFICAÇÃO DE TABELAS ---');
  const tableCheck: any = await prisma.$queryRaw`
    SELECT table_name 
    FROM information_schema.tables 
    WHERE table_schema = 'public' 
    ORDER BY table_name;
  `;
  console.log('Tabelas encontradas:', tableCheck.map((t: any) => t.table_name));

  console.log('\n--- 2. AULAS DO MÊS 1 DE DAVID ---');
  const user = await prisma.user.findUnique({ where: { email: process.env.TEST_EMAIL ?? 'demo@example.com' } });
  if (!user) {
    console.log('David não encontrado');
    return;
  }
  const tasks = await prisma.studyTask.findMany({
    where: { userId: user.id, month: 1 },
    select: { id: true, title: true, createdAt: true, isCustom: true, userEdited: true }
  });
  console.log('Aulas no banco:', tasks);

  console.log('\n--- 3. TOTAL GERAL DE DAVID ---');
  const totalTasks = await prisma.studyTask.count({ where: { userId: user.id } });
  const totalRecords = await prisma.studyRecord.count({ where: { userId: user.id } });
  console.log({ 
    email: user.email,
    displayName: user.displayName,
    totalTasks, 
    totalRecords, 
    baseDays: user.baseDays,
    targetDays: user.targetDays,
    showInRanking: user.showInRanking 
  });
}

check().then(() => process.exit(0)).catch(e => { console.error(e); process.exit(1); });
