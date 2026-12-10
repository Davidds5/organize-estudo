import { prisma } from '../src/lib/prisma';

async function main() {
  const david = await prisma.user.findUnique({
    where: { email: process.env.TEST_EMAIL ?? 'demo@example.com' },
    include: { tasks: true, months: true, studyRecords: true },
  });

  console.log('SELECT_FINAL_OUTPUT:');
  console.log(
    JSON.stringify(
      {
        id: david?.id,
        email: david?.email,
        displayName: david?.displayName,
        totalMonths: david?.months.length,
        totalTasks: david?.tasks.length,
        totalRecords: david?.studyRecords.length,
        baseDays: david?.baseDays,
        targetDays: david?.targetDays,
        showInRanking: david?.showInRanking,
        updatedAt: david?.updatedAt,
      },
      null,
      2
    )
  );
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());

