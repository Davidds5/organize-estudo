import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Aplicando migration aditiva para PlanItem e coluna priority...');

  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "plan_items" (
      "id" TEXT NOT NULL,
      "userId" TEXT NOT NULL,
      "date" TEXT NOT NULL,
      "taskId" TEXT,
      "title" TEXT NOT NULL,
      "priority" TEXT NOT NULL DEFAULT 'media',
      "plannedMinutes" INTEGER NOT NULL DEFAULT 30,
      "doneMinutes" INTEGER NOT NULL DEFAULT 0,
      "status" TEXT NOT NULL DEFAULT 'pendente',
      "order" INTEGER NOT NULL DEFAULT 0,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

      CONSTRAINT "plan_items_pkey" PRIMARY KEY ("id"),
      CONSTRAINT "plan_items_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
      CONSTRAINT "plan_items_taskId_fkey" FOREIGN KEY ("taskId") REFERENCES "study_tasks"("id") ON DELETE SET NULL ON UPDATE CASCADE
    );
  `);
  console.log('[OK] Tabela plan_items criada/verificada.');

  await prisma.$executeRawUnsafe(`
    CREATE INDEX IF NOT EXISTS "plan_items_userId_date_idx" ON "plan_items"("userId", "date");
  `);
  console.log('[OK] Índice plan_items_userId_date_idx criado/verificado.');

  await prisma.$executeRawUnsafe(`
    CREATE INDEX IF NOT EXISTS "plan_items_taskId_idx" ON "plan_items"("taskId");
  `);
  console.log('[OK] Índice plan_items_taskId_idx criado/verificado.');

  await prisma.$executeRawUnsafe(`
    ALTER TABLE "study_tasks" ADD COLUMN IF NOT EXISTS "priority" TEXT DEFAULT 'media';
  `);
  console.log('[OK] Coluna priority adicionada a study_tasks.');

  console.log('Migration executada com sucesso.');
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('Erro ao aplicar migration:', err);
    process.exit(1);
  });
