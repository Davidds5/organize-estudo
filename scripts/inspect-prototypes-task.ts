import { prisma } from '../src/lib/prisma';

async function run() {
  const user = await prisma.user.findUnique({
    where: { email: 'ds2945294@gmail.com' },
    include: {
      tasks: {
        where: {
          OR: [
            { title: { contains: 'Prototypes', mode: 'insensitive' } },
            { month: 2 },
          ],
        },
        orderBy: [{ month: 'asc' }, { order: 'asc' }],
      },
    },
  });

  console.log('Total de tarefas encontradas:', user?.tasks.length);
  user?.tasks.forEach((t) => {
    console.log(
      JSON.stringify(
        {
          id: t.id,
          month: t.month,
          order: t.order,
          title: t.title,
          spentHours: t.spentHours,
          estimatedHours: t.estimatedHours,
          status: t.status,
          userEdited: t.userEdited,
          isCustom: t.isCustom,
          createdAt: t.createdAt,
          updatedAt: t.updatedAt,
        },
        null,
        2
      )
    );
  });
}

run()
  .catch(console.error)
  .finally(() => prisma.$disconnect());

