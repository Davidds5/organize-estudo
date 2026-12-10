import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const user = await prisma.user.findUnique({
    where: { email: process.env.TEST_EMAIL ?? 'demo@example.com' },
    include: {
      tasks: {
        where: { month: 1 },
        orderBy: { order: "asc" }
      },
      months: {
        where: { month: 1 }
      }
    }
  });

  console.log("=== CONTA DAVID SILVA: MÊS 1 NO BANCO DE DADOS POSTGRES ===");
  console.log("Mês 1 título:", user?.months[0]?.title);
  console.log("Mês 1 userEdited:", user?.months[0]?.userEdited);
  console.log("Total de tarefas no banco no Mês 1:", user?.tasks.length);
  
  if (user?.tasks) {
    user.tasks.forEach((t, i) => {
      console.log(`[${i + 1}] ID: ${t.id} | status: ${t.status} | order: ${t.order} | title: "${t.title}" | userEdited: ${t.userEdited} | created: ${t.createdAt.toISOString()}`);
    });
  }
}

main().finally(() => prisma.$disconnect());

