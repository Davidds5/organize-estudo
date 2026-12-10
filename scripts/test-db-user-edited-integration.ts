import { PrismaClient } from '@prisma/client';
import assert from 'node:assert';
import { INITIAL_TASKS_SEED } from '../src/lib/storage';
import { isTaskContentEdited } from '../src/lib/task-content';

const prisma = new PrismaClient();

async function runIntegrationTest() {
  console.log('=== TESTE DE INTEGRAÇÃO NO BANCO: USEREDITED EM CONTAS NOVAS ===\n');

  const ts = Date.now();
  const testEmail = `new_account_test_${ts}@test.local`;
  let testUserId = '';

  try {
    // 1. Criar conta nova
    const user = await prisma.user.create({
      data: {
        name: 'Conta Nova Teste',
        displayName: 'NovaConta',
        email: testEmail,
        passwordHash: 'hash_fake_123',
        role: 'USER',
        status: 'ACTIVE',
      },
    });
    testUserId = user.id;
    console.log(`✅ Conta nova criada (ID: ${testUserId})`);

    // 2. Simular criação de aula template ao marcar status = 'completed'
    const templateTask = INITIAL_TASKS_SEED[0];
    const uniqueTaskId = `${templateTask.id}_${testUserId}`;
    const updates1 = { status: 'completed' };

    const isContentChanged1 = isTaskContentEdited(templateTask, updates1);
    assert.strictEqual(isContentChanged1, false, 'Apenas status não deve alterar conteúdo');

    const createdTask = await prisma.studyTask.create({
      data: {
        id: uniqueTaskId,
        userId: testUserId,
        month: templateTask.month,
        week: templateTask.week,
        category: templateTask.category,
        title: templateTask.title,
        description: templateTask.description,
        status: updates1.status,
        order: templateTask.order,
        estimatedHours: templateTask.estimatedHours,
        spentHours: templateTask.spentHours,
        userEdited: isContentChanged1, // Deve ser false!
        isCustom: false,
        completedAt: new Date(),
      },
    });

    console.log('1. Aula criada ao marcar status como completed:');
    console.log(`   - ID: ${createdTask.id}`);
    console.log(`   - Status: ${createdTask.status}`);
    console.log(`   - userEdited: ${createdTask.userEdited}`);
    assert.strictEqual(createdTask.userEdited, false, 'userEdited DEVE ser false ao criar aula marcando status!');

    // 3. Simular atualização de spentHours = 2.5
    const updates2 = { spentHours: 2.5 };
    const isContentChanged2 = isTaskContentEdited(createdTask, updates2);
    assert.strictEqual(isContentChanged2, false, 'Apenas spentHours não deve alterar conteúdo');

    const updatedHoursTask = await prisma.studyTask.update({
      where: { id: uniqueTaskId },
      data: {
        ...updates2,
        userEdited: createdTask.userEdited || isContentChanged2, // Deve continuar false!
      },
    });

    console.log('\n2. Aula atualizada com horas gastas (spentHours = 2.5):');
    console.log(`   - spentHours: ${updatedHoursTask.spentHours}`);
    console.log(`   - userEdited: ${updatedHoursTask.userEdited}`);
    assert.strictEqual(updatedHoursTask.userEdited, false, 'userEdited DEVE continuar false ao registrar horas!');

    // 4. Simular alteração de CONTEÚDO (título da aula)
    const updates3 = { title: 'JS ES6+: Loops, Map e Filter Aprofundados' };
    const isContentChanged3 = isTaskContentEdited(updatedHoursTask, updates3);
    assert.strictEqual(isContentChanged3, true, 'Alterar título DEVE alterar conteúdo!');

    const updatedTitleTask = await prisma.studyTask.update({
      where: { id: uniqueTaskId },
      data: {
        ...updates3,
        userEdited: updatedHoursTask.userEdited || isContentChanged3, // Deve virar true!
      },
    });

    console.log('\n3. Aula atualizada com novo título:');
    console.log(`   - title: ${updatedTitleTask.title}`);
    console.log(`   - userEdited: ${updatedTitleTask.userEdited}`);
    assert.strictEqual(updatedTitleTask.userEdited, true, 'userEdited DEVE virar true após mudar o título!');

    // 5. Simular nova atualização apenas de status em aula já editada pelo usuário
    const updates4 = { status: 'pending' };
    const isContentChanged4 = isTaskContentEdited(updatedTitleTask, updates4);
    assert.strictEqual(isContentChanged4, false);

    const updatedStatusAgainTask = await prisma.studyTask.update({
      where: { id: uniqueTaskId },
      data: {
        ...updates4,
        userEdited: updatedTitleTask.userEdited || isContentChanged4, // Deve manter true!
      },
    });

    console.log('\n4. Aula alterada de status novamente pós-edição:');
    console.log(`   - status: ${updatedStatusAgainTask.status}`);
    console.log(`   - userEdited: ${updatedStatusAgainTask.userEdited}`);
    assert.strictEqual(updatedStatusAgainTask.userEdited, true, 'userEdited DEVE permanecer true mesmo se o status mudar!');

    console.log('\n🏆 SUCESSO TOTAL: Lógica de userEdited validada no banco de dados!');
  } finally {
    if (testUserId) {
      await prisma.studySubtask.deleteMany({ where: { task: { userId: testUserId } } });
      await prisma.studyTask.deleteMany({ where: { userId: testUserId } });
      await prisma.user.delete({ where: { id: testUserId } });
      console.log('🧹 Conta de teste descartável excluída.');
    }
  }

  // 6. Confirmação do AGENTS.md: conta do David intacta
  const david = await prisma.user.findUnique({
    where: { email: process.env.TEST_EMAIL ?? 'demo@example.com' },
    select: { id: true, email: true, baseDays: true },
  });
  const tasksCount = await prisma.studyTask.count({ where: { userId: david!.id } });
  const modulesCount = await prisma.studyMonth.count({ where: { userId: david!.id } });

  assert.strictEqual(david!.baseDays, 26);
  assert.strictEqual(tasksCount, 25);
  assert.strictEqual(modulesCount, 6);
  console.log('🛡️ AGENTS.md verificado: Conta do David 100% intacta (25 aulas, 6 módulos, baseDays 26).');
}

runIntegrationTest().catch((e) => {
  console.error('❌ Falha:', e);
  process.exit(1);
});

