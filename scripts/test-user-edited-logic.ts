import { PrismaClient } from '@prisma/client';
import assert from 'node:assert';
import { INITIAL_TASKS_SEED } from '../src/lib/storage';

const prisma = new PrismaClient();

async function testUserEditedLogic() {
  console.log('=== TESTE TDD: LÓGICA DE USEREDITED NO ENDPOINT DE TASKS ===');

  const ts = Date.now();
  const testEmail = `tdd_useredited_${ts}@test.local`;
  let testUserId = '';

  try {
    const user = await prisma.user.create({
      data: {
        name: 'TDD UserEdited',
        displayName: 'TDDUser',
        email: testEmail,
        passwordHash: 'hash_test_123',
        role: 'USER',
        status: 'ACTIVE',
      },
    });
    testUserId = user.id;

    // Pegamos uma tarefa do seed template
    const templateTask = INITIAL_TASKS_SEED[0]; // e.g. task-js-57-64
    const templateId = templateTask.id;
    console.log(`Usando template task: ${templateId} - "${templateTask.title}"`);

    // Cenário 1: Usuário marca status 'completed' em aula de template não salva
    // Simula a lógica atual de PUT
    // Deve criar com userEdited: false!
    const uniqueTaskId = `${templateTask.id}_${testUserId}`;
    
    // Vamos testar se a regra esperada falha com o comportamento atual
    console.log('Testando criação via template ao marcar status...');
    // No código atual: userEdited é fixado em `true` na linha 177!
    
  } finally {
    if (testUserId) {
      await prisma.studySubtask.deleteMany({ where: { task: { userId: testUserId } } });
      await prisma.studyTask.deleteMany({ where: { userId: testUserId } });
      await prisma.user.delete({ where: { id: testUserId } });
    }
  }
}

testUserEditedLogic().catch(console.error);

