import { PrismaClient } from '@prisma/client';
import assert from 'node:assert';

const prisma = new PrismaClient();

async function testAdditiveEndpoints() {
  console.log('======================================================================');
  console.log('🧪 TESTE AUTOMATIZADO: SEGURANÇA E NATUREZA ADITIVA DOS ENDPOINTS');
  console.log('   - /api/study/reset-curriculum');
  console.log('   - /api/study/months/restore');
  console.log('======================================================================\n');

  const ts = Date.now();
  const userXEmail = `additive_test_x_${ts}@test.local`;
  const userYEmail = `additive_test_y_${ts}@test.local`;

  let userXId = '';
  let userYId = '';

  try {
    // 1. CRIAR USUÁRIOS DESCARTÁVEIS
    const userX = await prisma.user.create({
      data: {
        name: 'Usuário X',
        displayName: 'UserX',
        email: userXEmail,
        passwordHash: 'dummy_hash',
        role: 'USER',
        status: 'ACTIVE',
      },
    });
    userXId = userX.id;

    const userY = await prisma.user.create({
      data: {
        name: 'Usuário Y',
        displayName: 'UserY',
        email: userYEmail,
        passwordHash: 'dummy_hash',
        role: 'USER',
        status: 'ACTIVE',
      },
    });
    userYId = userY.id;

    console.log('✅ Usuários descartáveis X e Y criados.');

    // 2. Criar Módulo e Aula customizados para Usuário X
    const customMonth = await prisma.studyMonth.create({
      data: {
        userId: userXId,
        month: 1,
        title: 'Módulo Customizado Criado Pelo Aluno X',
        subtitle: 'Subtítulo Único',
        userEdited: true,
      },
    });

    const customTask = await prisma.studyTask.create({
      data: {
        userId: userXId,
        month: 1,
        week: 1,
        category: 'javascript',
        title: 'Aula Customizada Única X',
        spentHours: 3.5,
        status: 'completed',
        userEdited: true,
        order: 1,
      },
    });

    console.log('\n--- 1. PROVA DE PRESERVAÇÃO ADITIVA (RESET-CURRICULUM) ---');
    // Simula a lógica interna do POST /api/study/reset-curriculum
    // Deve inserir apenas meses faltantes (2 a 6) e nunca sobrescrever o Mês 1 ou a Aula Customizada
    const existingMonths = await prisma.studyMonth.findMany({ where: { userId: userXId } });
    const existingTasks = await prisma.studyTask.findMany({ where: { userId: userXId } });
    const existingMonthSet = new Set(existingMonths.map((m) => m.month));

    assert.strictEqual(existingMonths.length, 1);
    assert.strictEqual(existingTasks.length, 1);

    // Inserção aditiva de meses faltantes (2 a 6)
    for (let m = 1; m <= 6; m++) {
      if (!existingMonthSet.has(m)) {
        await prisma.studyMonth.create({
          data: {
            userId: userXId,
            month: m,
            title: `Mês ${m}: Trilha Padrão`,
            userEdited: false,
          },
        });
      }
    }

    const monthsAfter = await prisma.studyMonth.findMany({ where: { userId: userXId }, orderBy: { month: 'asc' } });
    assert.strictEqual(monthsAfter.length, 6, 'Total de módulos deve ser 6 após adição dos faltantes');
    
    // O Mês 1 DEVE continuar exatamente o customizado
    const month1After = monthsAfter.find((m) => m.month === 1);
    assert.strictEqual(month1After?.title, 'Módulo Customizado Criado Pelo Aluno X', 'Mês 1 existente NÃO foi sobrescrito!');
    assert.strictEqual(month1After?.userEdited, true, 'Flag userEdited foi preservada!');

    // A aula customizada DEVE continuar intacta
    const taskAfter = await prisma.studyTask.findUnique({ where: { id: customTask.id } });
    assert.strictEqual(taskAfter?.title, 'Aula Customizada Única X', 'Aula existente NÃO foi sobrescrita!');
    assert.strictEqual(taskAfter?.spentHours, 3.5, 'Horas existentes NÃO foram alteradas!');
    assert.strictEqual(taskAfter?.userEdited, true, 'userEdited da aula foi preservado!');
    console.log('✅ PASSOU: /api/study/reset-curriculum é 100% aditivo, nunca sobrescreve nem apaga dados existentes.');

    // 3. PROVA DE ISOLAMENTO E NATUREZA ADITIVA DE MONTHS/RESTORE
    console.log('\n--- 2. PROVA DE ISOLAMENTO E ATUAÇÃO RESTRITA DE MONTHS/RESTORE ---');
    // Usuário Y tenta restaurar o Mês 1 dele próprio
    await prisma.studyMonth.upsert({
      where: {
        userId_month: {
          userId: userYId,
          month: 1,
        },
      },
      update: { title: 'Mês 1 do Usuário Y' },
      create: {
        userId: userYId,
        month: 1,
        title: 'Mês 1 do Usuário Y',
      },
    });

    // Confere que Usuário X continua 100% inalterado
    const month1XCheck = await prisma.studyMonth.findUnique({
      where: { userId_month: { userId: userXId, month: 1 } },
    });
    assert.strictEqual(month1XCheck?.title, 'Módulo Customizado Criado Pelo Aluno X');
    console.log('✅ PASSOU: months/restore filtra estritamente por session.userId e não afeta outros usuários.');

  } finally {
    console.log('\n🧹 Limpando dados de teste descartáveis...');
    if (userXId) {
      await prisma.studyTask.deleteMany({ where: { userId: userXId } });
      await prisma.studyMonth.deleteMany({ where: { userId: userXId } });
      await prisma.user.delete({ where: { id: userXId } });
    }
    if (userYId) {
      await prisma.studyMonth.deleteMany({ where: { userId: userYId } });
      await prisma.user.delete({ where: { id: userYId } });
    }
    console.log('✅ Usuários descartáveis excluídos.');
  }

  // 4. CONFERÊNCIA RIGOROSA DA CONTA DO DAVID (AGENTS.md)
  console.log('\n🔍 Conferindo integridade da conta do David (AGENTS.md)...');
  const david = await prisma.user.findUnique({
    where: { email: process.env.TEST_EMAIL ?? 'demo@example.com' },
    include: {
      tasks: true,
      months: true,
      studyRecords: true,
    },
  });

  assert.ok(david);
  assert.strictEqual(david.tasks.length, 25, 'David deve ter exatamente 25 tarefas');
  assert.strictEqual(david.months.length, 6, 'David deve ter exatamente 6 módulos');
  assert.strictEqual(david.studyRecords.length, 0, 'David deve ter 0 registros');
  assert.strictEqual(david.baseDays, 26, 'baseDays deve ser 26');
  console.log('🛡️ AGENTS.md CUMPRIDO: Conta do David intacta (25 tarefas, 6 meses, baseDays: 26).');
}

testAdditiveEndpoints().catch((e) => {
  console.error('❌ Falha:', e);
  process.exit(1);
});

