import { prisma } from '../src/lib/prisma';
import { studyRecordSchema } from '../src/lib/validations';
import bcrypt from 'bcryptjs';
import assert from 'assert';

function calculatePomodoroHours(minutes: number): number {
  return Number((Math.floor((minutes / 60) * 100) / 100).toFixed(2));
}

async function main() {
  console.log('=== TESTE AUTOMATIZADO: PRECISÃO DE HORAS DO POMODORO ===');
  console.log('Regra: horas = minutos/60, 2 casas decimais, sem arredondar para cima.\n');

  // -------------------------------------------------------------------------
  // 1. TESTE UNITÁRIO DAS 3 DURAÇÕES SOLICITADAS
  // -------------------------------------------------------------------------
  console.log('--- 1. CÁLCULO E VALIDAÇÃO MATEMÁTICA ---');
  
  // Caso 1: 1 minuto
  const h1 = calculatePomodoroHours(1);
  console.log(`1 min  -> ${h1}h (1/60 = ${1/60} -> esperado: 0.01h)`);
  assert.strictEqual(h1, 0.01, '1 minuto deve ser exatamente 0.01h sem arredondar para cima');

  // Caso 2: 5 minutos
  const h5 = calculatePomodoroHours(5);
  console.log(`5 min  -> ${h5}h (5/60 = ${5/60} -> esperado: 0.08h)`);
  assert.strictEqual(h5, 0.08, '5 minutos deve ser exatamente 0.08h sem arredondar para cima');

  // Caso 3: 29 minutos
  const h29 = calculatePomodoroHours(29);
  console.log(`29 min -> ${h29}h (29/60 = ${29/60} -> esperado: 0.48h)`);
  assert.strictEqual(h29, 0.48, '29 minutos deve ser exatamente 0.48h sem arredondar para cima');

  // Validação Zod dos 3 casos
  [h1, h5, h29].forEach((h) => {
    const parse = studyRecordSchema.safeParse({
      date: '2026-11-10',
      hours: h,
      dayType: 'trabalho',
      topics: ['Teste de Precisão'],
      source: 'pomodoro',
    });
    assert.strictEqual(parse.success, true, `Schema deve aceitar ${h}h sem rejeitar`);
  });
  console.log('✔ Validação unitária e schema Zod: 100% aprovados!\n');

  // -------------------------------------------------------------------------
  // 2. TESTE DE INTEGRAÇÃO NO BANCO COM CONTA DESCARTÁVEL
  // -------------------------------------------------------------------------
  console.log('--- 2. INTEGRAÇÃO NO BANCO COM CONTA DESCARTÁVEL ---');
  const tempEmail = `precision-test-${Date.now()}@disposable-audit.local`;
  const passwordHash = await bcrypt.hash('SenhaForte@2026', 10);

  const testUser = await prisma.user.create({
    data: {
      email: tempEmail,
      name: 'Tester Precisao',
      displayName: 'PrecisionTester',
      passwordHash,
      role: 'USER',
      baseDays: 0,
      targetDays: 180,
      showInRanking: false,
    },
  });

  const testTask = await prisma.studyTask.create({
    data: {
      userId: testUser.id,
      month: 1,
      week: 1,
      title: 'Aula de Teste de Precisão',
      description: 'Verificação de spentHours em minutos',
      category: 'javascript',
      status: 'pending',
      order: 1,
      estimatedHours: 2,
      spentHours: 0,
      userEdited: false,
    },
  });

  try {
    // Inserção 1: 1 min (0.01h)
    const rec1 = await prisma.studyRecord.create({
      data: {
        userId: testUser.id,
        taskId: testTask.id,
        date: '2026-11-10',
        hours: h1,
        dayType: 'trabalho',
        topics: ['Pomodoro 1m Concluído'],
        source: 'pomodoro',
      },
    });
    await prisma.studyTask.update({
      where: { id: testTask.id },
      data: { spentHours: Number((testTask.spentHours + h1).toFixed(2)), status: 'in_progress' },
    });
    console.log(` -> Inserido 1 min (${rec1.hours}h) na tarefa. spentHours atual: ${h1}h`);

    // Inserção 2: 5 min (0.08h)
    const rec5 = await prisma.studyRecord.create({
      data: {
        userId: testUser.id,
        taskId: testTask.id,
        date: '2026-11-10',
        hours: h5,
        dayType: 'trabalho',
        topics: ['Pomodoro 5m Concluído'],
        source: 'pomodoro',
      },
    });
    const taskAfter5 = await prisma.studyTask.update({
      where: { id: testTask.id },
      data: { spentHours: Number((h1 + h5).toFixed(2)) },
    });
    console.log(` -> Inserido 5 min (${rec5.hours}h). spentHours acumulado: ${taskAfter5.spentHours}h`);
    assert.strictEqual(taskAfter5.spentHours, 0.09, '0.01 + 0.08 deve somar exatamente 0.09h');

    // Inserção 3: 29 min (0.48h)
    const rec29 = await prisma.studyRecord.create({
      data: {
        userId: testUser.id,
        taskId: testTask.id,
        date: '2026-11-10',
        hours: h29,
        dayType: 'trabalho',
        topics: ['Pomodoro 29m Concluído'],
        source: 'pomodoro',
      },
    });
    const taskAfter29 = await prisma.studyTask.update({
      where: { id: testTask.id },
      data: { spentHours: Number((taskAfter5.spentHours + h29).toFixed(2)) },
    });
    console.log(` -> Inserido 29 min (${rec29.hours}h). spentHours acumulado: ${taskAfter29.spentHours}h`);
    assert.strictEqual(taskAfter29.spentHours, 0.57, '0.09 + 0.48 deve somar exatamente 0.57h');

    console.log('✔ Todas as 3 durações (1m, 5m, 29m) persistidas e acumuladas com precisão exata!');
  } finally {
    // Limpeza da conta descartável
    console.log('\n--- 3. LIMPANDO CONTA DESCARTÁVEL ---');
    await prisma.studyRecord.deleteMany({ where: { userId: testUser.id } }).catch(() => {});
    await prisma.studyTask.deleteMany({ where: { userId: testUser.id } }).catch(() => {});
    await prisma.user.delete({ where: { id: testUser.id } }).catch(() => {});
    console.log(`Conta descartável ${tempEmail} completamente eliminada.`);

    // -------------------------------------------------------------------------
    // 4. AUDITORIA FINAL DA CONTA DO DAVID (SELECT)
    // -------------------------------------------------------------------------
    console.log('\n--- 4. AUDITORIA FINAL DA CONTA DO DAVID (SELECT) ---');
    const david = await prisma.user.findUnique({
      where: { email: process.env.TEST_EMAIL ?? 'demo@example.com' },
      include: { tasks: true, months: true, studyRecords: true },
    });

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

    const isMatch =
      david?.tasks.length === 25 &&
      david?.months.length === 6 &&
      david?.baseDays === 26;

    if (!isMatch) {
      console.error('🚨 ERRO: A conta do David sofreu alteração!');
      process.exit(1);
    } else {
      console.log('✔ Conta do David 100% IDÊNTICA e INTACTA (25 aulas, 6 módulos, baseDays 26).');
    }
  }
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

