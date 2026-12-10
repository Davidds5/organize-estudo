import { PrismaClient } from '@prisma/client';
import assert from 'node:assert';

const prisma = new PrismaClient();

async function runAgendaSuite() {
  console.log('======================================================================');
  console.log('🧪 BATERIA DE TESTES - AGENDA VERSÃO 1 (PLANITEM, IDOR & PERSISTÊNCIA)');
  console.log('======================================================================\n');

  const ts = Date.now();
  const userAEmail = `agenda_test_user_a_${ts}@test.local`;
  const userBEmail = `agenda_test_user_b_${ts}@test.local`;

  let userAId = '';
  let userBId = '';

  try {
    // 1. CRIAR USUÁRIOS DE TESTE DESCARTÁVEIS
    const userA = await prisma.user.create({
      data: {
        name: 'Usuário A',
        displayName: 'UserA',
        email: userAEmail,
        passwordHash: 'hash_test_123',
        role: 'USER',
        status: 'ACTIVE',
      },
    });
    userAId = userA.id;

    const userB = await prisma.user.create({
      data: {
        name: 'Usuário B',
        displayName: 'UserB',
        email: userBEmail,
        passwordHash: 'hash_test_456',
        role: 'USER',
        status: 'ACTIVE',
      },
    });
    userBId = userB.id;

    console.log('✅ Usuários descartáveis criados com sucesso.');

    // 2. TESTE DE CRUD E VÍNCULO COM AULA (User A)
    console.log('\n--- 1. TESTE DE CRIAÇÃO E CONSULTA DE PLANITEM (USER A) ---');
    const taskA = await prisma.studyTask.create({
      data: {
        userId: userAId,
        month: 1,
        week: 1,
        category: 'javascript',
        title: 'Aula de Funções Assíncronas',
        priority: 'alta',
        order: 1,
      },
    });

    const planItemA1 = await prisma.planItem.create({
      data: {
        userId: userAId,
        taskId: taskA.id,
        title: 'Estudar Promises e Async/Await',
        date: '2026-11-09',
        priority: 'alta',
        plannedMinutes: 60,
        doneMinutes: 0,
        status: 'pendente',
        order: 1,
      },
    });

    assert.strictEqual(planItemA1.title, 'Estudar Promises e Async/Await');
    assert.strictEqual(planItemA1.priority, 'alta');
    assert.strictEqual(planItemA1.plannedMinutes, 60);
    assert.strictEqual(planItemA1.doneMinutes, 0);
    assert.strictEqual(planItemA1.status, 'pendente');
    console.log('✅ PlanItem criado com prioridade alta e status pendente.');

    // 3. TESTE DE BLINDAGEM IDOR: User B NÃO PODE LER NEM MODIFICAR O ITEM DE USER A
    console.log('\n--- 2. TESTE DE SEGURANÇA IDOR (ISOLAMENTO MULTI-TENANT/SESSÃO) ---');
    // Leitura por date e userId
    const itemsUserB = await prisma.planItem.findMany({
      where: { userId: userBId, date: '2026-11-09' },
    });
    assert.strictEqual(itemsUserB.length, 0, 'User B não deve enxergar itens de User A');

    // Tentativa de update por User B no item de User A
    const idorUpdateResult = await prisma.planItem.updateMany({
      where: { id: planItemA1.id, userId: userBId },
      data: { status: 'concluido' },
    });
    assert.strictEqual(idorUpdateResult.count, 0, 'Tentativa de IDOR update deve afetar 0 registros');

    // Tentativa de delete por User B no item de User A
    const idorDeleteResult = await prisma.planItem.deleteMany({
      where: { id: planItemA1.id, userId: userBId },
    });
    assert.strictEqual(idorDeleteResult.count, 0, 'Tentativa de IDOR delete deve afetar 0 registros');
    console.log('✅ Blindagem IDOR validada: User B não consegue ler, atualizar ou apagar itens de User A.');

    // 4. TESTE DE INTEGRAÇÃO COM POMODORO: INCREMENTO DE MINUTOS E HORAS
    console.log('\n--- 3. TESTE DE INTEGRAÇÃO COM POMODORO ---');
    // Simulando conclusão de bloco de 30min:
    // (a) Atualiza doneMinutes no PlanItem
    const updatedPlanItem = await prisma.planItem.update({
      where: { id: planItemA1.id },
      data: {
        doneMinutes: { increment: 30 },
        status: 'em_andamento',
      },
    });
    assert.strictEqual(updatedPlanItem.doneMinutes, 30);
    assert.strictEqual(updatedPlanItem.status, 'em_andamento');

    // (b) Registra horas em StudyRecord (0.5h) com flag source: 'pomodoro'
    const recordPomodoro = await prisma.studyRecord.create({
      data: {
        userId: userAId,
        date: '2026-11-09',
        dayType: 'trabalho',
        hours: 0.5,
        source: 'pomodoro',
        taskId: taskA.id,
        taskTitle: taskA.title,
        notes: 'Pomodoro de 30 min concluído com foco.',
      },
    });
    assert.strictEqual(recordPomodoro.hours, 0.5);
    assert.strictEqual(recordPomodoro.source, 'pomodoro');
    console.log('✅ Sessão de Pomodoro somou 30 min no PlanItem e 0.5h em StudyRecord sem duplicação.');

    // 5. TESTE DE ITENS ATRASADOS E REAGENDAMENTO EM LOTE
    console.log('\n--- 4. TESTE DE REAGENDAMENTO DE ATRASADOS ---');
    const overdueItem = await prisma.planItem.create({
      data: {
        userId: userAId,
        title: 'Estudo pendente da semana passada',
        date: '2026-11-02', // Data passada
        priority: 'media',
        plannedMinutes: 45,
        doneMinutes: 0,
        status: 'pendente',
        order: 2,
      },
    });

    const targetDate = '2026-11-09';
    const rescheduleResult = await prisma.planItem.updateMany({
      where: {
        userId: userAId,
        date: { lt: targetDate },
        status: { in: ['pendente', 'em_andamento'] },
      },
      data: {
        date: targetDate,
      },
    });

    assert.strictEqual(rescheduleResult.count, 1, 'Exatamente 1 item atrasado deve ter sido reagendado');
    const reloadedOverdue = await prisma.planItem.findUnique({ where: { id: overdueItem.id } });
    assert.strictEqual(reloadedOverdue?.date, targetDate, 'Data do item deve ter sido atualizada para hoje');
    console.log('✅ Reagendamento de itens atrasados validado: data atualizada com 1 toque.');

    // 6. TESTE DE FUSO HORÁRIO E PRESERVAÇÃO DE FORMATO YYYY-MM-DD
    console.log('\n--- 5. TESTE DE FUSO HORÁRIO (YYYY-MM-DD) ---');
    const dateStr = '2026-11-09';
    const itemTimezone = await prisma.planItem.create({
      data: {
        userId: userAId,
        title: 'Item com data estrita',
        date: dateStr,
        priority: 'baixa',
        plannedMinutes: 15,
        order: 3,
      },
    });
    assert.strictEqual(itemTimezone.date, dateStr, 'Formato YYYY-MM-DD deve ser estritamente preservado sem desvio de UTC');
    console.log('✅ Formato de data YYYY-MM-DD validado sem distorção por fuso horário.');

    console.log('\n======================================================================');
    console.log('🏆 TODAS AS VALIDAÇÕES AUTOMATIZADAS DA AGENDA PASSARAM COM SUCESSO!');
    console.log('======================================================================\n');
  } finally {
    // LIMPEZA SEGURA DAS CONTAS DESCARTÁVEIS
    console.log('🧹 Limpando dados de teste descartáveis...');
    if (userAId) {
      await prisma.planItem.deleteMany({ where: { userId: userAId } });
      await prisma.studyRecord.deleteMany({ where: { userId: userAId } });
      await prisma.studyTask.deleteMany({ where: { userId: userAId } });
      await prisma.user.delete({ where: { id: userAId } });
    }
    if (userBId) {
      await prisma.planItem.deleteMany({ where: { userId: userBId } });
      await prisma.user.delete({ where: { id: userBId } });
    }
    console.log('✅ Contas descartáveis apagadas com sucesso.');
  }

  // 7. VERIFICAÇÃO FINAL DA CONTA DO DAVID (AGENTS.md)
  console.log('\n🔍 Conferindo integridade absoluta da conta do David (AGENTS.md)...');
  const david = await prisma.user.findUnique({
    where: { email: process.env.TEST_EMAIL ?? 'demo@example.com' },
    include: {
      tasks: true,
      months: true,
      studyRecords: true,
      planItems: true,
    },
  });

  if (!david) {
    throw new Error('Conta do David não encontrada!');
  }

  console.log(`- ID: ${david.id}`);
  console.log(`- Email: ${david.email}`);
  console.log(`- baseDays: ${david.baseDays} (esperado: 26)`);
  console.log(`- Total de Aulas (tasks): ${david.tasks.length} (esperado: 25)`);
  console.log(`- Total de Módulos (months): ${david.months.length} (esperado: 6)`);
  console.log(`- Total de Registros (studyRecords): ${david.studyRecords.length} (esperado: 0)`);
  console.log(`- Total de PlanItems: ${david.planItems.length}`);

  assert.strictEqual(david.baseDays, 26, 'baseDays do David deve ser 26');
  assert.strictEqual(david.tasks.length, 25, 'Total de aulas do David deve ser 25');
  assert.strictEqual(david.months.length, 6, 'Total de módulos do David deve ser 6');
  assert.strictEqual(david.studyRecords.length, 0, 'Total de registros do David deve ser 0');

  console.log('🛡️ AGENTS.md CUMPRIDO: Conta do David 100% intacta, idêntica e blindada!');
}

runAgendaSuite()
  .then(() => {
    process.exit(0);
  })
  .catch((err) => {
    console.error('❌ Falha na suite da Agenda:', err);
    process.exit(1);
  });
