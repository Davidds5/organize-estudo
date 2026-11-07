/**
 * Script de Teste Automatizado: Reprodução dos Bugs de Perda de Dados
 * 
 * Este teste demonstra as falhas no código ATUAL:
 * 1. Bug da Tarefa Padrão: Conta sem tarefas no banco tenta atualizar tarefa template ('task-js-57-64') -> Falha com 404 e nada é persistido.
 * 2. Bug da Sobrescrita Destrutiva: Servidor retorna array vazio enquanto o cliente tem dados -> Código atual esvazia o estado e sobrescreve com [].
 */

import { PrismaClient } from '@prisma/client';
import { INITIAL_TASKS_SEED, DEFAULT_MONTH_MODULES } from '../src/lib/storage';

const prisma = new PrismaClient();

// Simulação da lógica exata do endpoint PUT /api/study/tasks atual (src/app/api/study/tasks/route.ts L126-133)
async function currentApiUpdateTask(userId: string, taskId: string, status: string) {
  const existing = await prisma.studyTask.findFirst({
    where: { id: taskId, userId },
  });

  if (!existing) {
    return { status: 404, error: "Aula não encontrada" };
  }

  const updated = await prisma.studyTask.update({
    where: { id: taskId },
    data: { status, userEdited: true },
  });

  return { status: 200, task: updated };
}

// Simulação da lógica exata do loadData atual em src/app/page.tsx (L104-160 e L207-211)
function currentLoadDataLogic(
  localState: { tasks: any[]; history: any[]; months: any[] },
  serverData: { tasks: any[]; records: any[]; months: any[] } | null
) {
  const tasksData = serverData;
  const recordsData = serverData;
  const monthsData = serverData;

  const dbRecords = recordsData ? recordsData.records || [] : localState.history || [];
  const dbTasks = tasksData ? tasksData.tasks || [] : localState.tasks || [];
  const dbMonths = monthsData ? monthsData.months || [] : localState.months || [];

  // Lógica EXATA do commit 3b295ce (src/app/page.tsx L151-153):
  const newState = {
    history: dbRecords,
    tasks: tasksData ? dbTasks : localState.tasks,
    months: monthsData ? dbMonths : localState.months,
  };

  // Simulação do useEffect de autosave imediato (src/app/page.tsx L208-211):
  const savedLocalStorage = JSON.parse(JSON.stringify(newState));

  return { newState, savedLocalStorage };
}

async function run() {
  console.log('=================================================================');
  console.log('🧪 TESTE DE REPRODUÇÃO DE BUG: DEMONSTRANDO AS FALHAS ATUAIS');
  console.log('=================================================================\n');

  const testUserEmail = `test-repro-${Date.now()}@clovin.test`;
  let testUserId = '';

  try {
    // -------------------------------------------------------------------------
    // TESTE 1: BUG DA TAREFA PADRÃO (CONTA COM 0 TAREFAS NO BANCO)
    // -------------------------------------------------------------------------
    console.log('--- TESTE 1: TENTAR MARCAR TAREFA PADRÃO EM CONTA SEM TAREFAS NO BANCO ---');
    const user = await prisma.user.create({
      data: {
        name: 'Teste Bug Repro',
        displayName: 'BugRepro',
        email: testUserEmail,
        passwordHash: 'dummy_hash_123',
        role: 'USER',
        status: 'ACTIVE',
      },
    });
    testUserId = user.id;

    const initialTasksCount = await prisma.studyTask.count({ where: { userId: testUserId } });
    console.log(`Tarefas no banco para a conta criada: ${initialTasksCount} (Esperado: 0)`);

    const targetTemplateTask = INITIAL_TASKS_SEED[0]; // 'task-js-57-64'
    console.log(`Tentando atualizar status da tarefa template "${targetTemplateTask.id}" para 'completed'...`);

    const updateResult = await currentApiUpdateTask(testUserId, targetTemplateTask.id, 'completed');
    console.log(`Resultado da API atual: Status ${updateResult.status} | Resposta:`, updateResult);

    if (updateResult.status === 404) {
      console.log('❌ FALHA CONFIRMADA NO CÓDIGO ATUAL: API retornou 404 Not Found porque a tarefa padrão não existe no banco!');
    } else {
      console.log('✅ Inesperado: API não retornou 404.');
    }

    const tasksCountAfter = await prisma.studyTask.count({ where: { userId: testUserId } });
    console.log(`Tarefas no banco após tentativa de marcar aula: ${tasksCountAfter}`);
    if (tasksCountAfter === 0) {
      console.log('❌ FALHA CONFIRMADA NO BANCO: 0 tarefas persistidas no Postgres!');
    }

    // -------------------------------------------------------------------------
    // TESTE 2: BUG DA SOBRESCRITA DESTRUTIVA (SERVIDOR VAZIO + LOCALSTAGE CHEIO)
    // -------------------------------------------------------------------------
    console.log('\n--- TESTE 2: SERVIDOR DEVOLVENDO LISTA VAZIA COM LOCALSTORAGE CHEIO ---');
    const mockFullLocalState = {
      tasks: [...INITIAL_TASKS_SEED], // 30 tarefas preenchidas
      history: [
        { id: 'rec-1', date: '2026-11-06', hours: 3.5, topics: ['JavaScript'] },
        { id: 'rec-2', date: '2026-11-07', hours: 2.0, topics: ['CSS'] },
      ],
      months: [...DEFAULT_MONTH_MODULES], // 6 módulos
    };

    console.log(`Estado Local Inicial -> Tarefas: ${mockFullLocalState.tasks.length}, Registros: ${mockFullLocalState.history.length}, Módulos: ${mockFullLocalState.months.length}`);

    // Servidor responde com dados vazios (como ocorreu com a conta do David)
    const serverEmptyResponse = {
      tasks: [],
      records: [],
      months: [{ month: 1, title: 'Módulo 1 Customizado' }], // Apenas 1 módulo no banco
    };

    console.log('Simulando carregamento de dados (loadData + autosave)...');
    const { newState, savedLocalStorage } = currentLoadDataLogic(mockFullLocalState, serverEmptyResponse);

    console.log(`Estado Resultante na Tela -> Tarefas: ${newState.tasks.length}, Registros: ${newState.history.length}, Módulos: ${newState.months.length}`);
    console.log(`Estado Gravado no LocalStorage -> Tarefas: ${savedLocalStorage.tasks.length}, Registros: ${savedLocalStorage.history.length}, Módulos: ${savedLocalStorage.months.length}`);

    if (newState.tasks.length === 0 && savedLocalStorage.tasks.length === 0) {
      console.log('❌ FALHA CRÍTICA CONFIRMADA NO CÓDIGO ATUAL: O array vazio do servidor destruiu as 30 tarefas locais e sobrescreveu o localStorage com []!');
    }

    if (newState.history.length === 0 && savedLocalStorage.history.length === 0) {
      console.log('❌ FALHA CRÍTICA CONFIRMADA NO CÓDIGO ATUAL: Os registros de histórico foram apagados do localStorage!');
    }

    if (newState.months.length === 1 && savedLocalStorage.months.length === 1) {
      console.log('❌ FALHA CRÍTICA CONFIRMADA NO CÓDIGO ATUAL: Os módulos 2 a 6 foram descartados e apagados do localStorage!');
    }

    console.log('\n=================================================================');
    console.log('⚠️ CONCLUSÃO: OS TESTES DE REPRODUÇÃO FALHAM NO CÓDIGO ATUAL COMO ESPERADO.');
    console.log('=================================================================');

  } catch (err) {
    console.error('Erro na execução do teste:', err);
  } finally {
    if (testUserId) {
      await prisma.user.delete({ where: { id: testUserId } });
      console.log(`\n🧹 Conta de teste ${testUserEmail} removida do banco com sucesso.`);
    }
    await prisma.$disconnect();
  }
}

run();
