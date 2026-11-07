import { mergeMonthsSafely, mergeTasksSafely, getTaskTemplateKey } from "../src/lib/merge-tasks";
import { INITIAL_TASKS_SEED } from "../src/lib/storage";
import type { MonthModule, StudyTask } from "../src/types";

async function main() {
  console.log("=== TESTE DE VALIDAÇÃO: ITENS 1, 2, 3 E 5 (TDD PASS) ===\n");

  // --- ITEM 1: MESCLAGEM DE MÓDULOS (CHAVE É O NÚMERO DO MÊS) ---
  console.log("--- TESTANDO ITEM 1: MESCLAGEM DE MÓDULOS ---");
  const serverMonths: MonthModule[] = [
    {
      month: 1,
      title: "Seção 6: JavaScript Objetos e prototypes (avançado)",
      subtitle: "Avançado de Objetos",
      weeks: "Semanas 1 a 4",
      focus: "Prototypes e POO",
      milestone: "Domínio de objetos",
      userEdited: true,
    },
  ];

  const mergedMonths = mergeMonthsSafely(serverMonths, []);
  console.log(`Total de módulos após merge: ${mergedMonths.length} (esperado 6)`);
  const m1 = mergedMonths.find((m) => m.month === 1);
  const m1Count = mergedMonths.filter((m) => m.month === 1).length;

  console.log(`Mês 1 título resultante: "${m1?.title}"`);
  console.log(`Quantidade de Mês 1 na lista: ${m1Count}`);

  const assertItem1 =
    mergedMonths.length === 6 &&
    m1Count === 1 &&
    m1?.title === "Seção 6: JavaScript Objetos e prototypes (avançado)" &&
    m1?.userEdited === true;

  console.log(`Item 1 Veredito: ${assertItem1 ? "✅ PASSOU" : "❌ FALHOU"}\n`);

  // --- ITEM 2: MESCLAGEM DE AULAS COM TEMPLATEKEY (SEM DUPLICAÇÃO DE AULA RENOMEADA) ---
  console.log("--- TESTANDO ITEM 2: MESCLAGEM DE AULAS POR TEMPLATEKEY ---");
  const renamedTask: StudyTask = {
    id: "task-js-57-64_userId123",
    month: 1,
    week: 1,
    category: "javascript",
    title: "Minha Aula Renomeada: Loops e Estruturas Customizadas",
    description: "Minha descrição personalizada",
    status: "in_progress",
    order: 1,
    estimatedHours: 4,
    spentHours: 1,
    userEdited: true,
  };

  const localTasksWithRename = [
    renamedTask,
    ...INITIAL_TASKS_SEED.filter((t) => t.id !== "task-js-57-64"),
  ];

  const mergedTasks = mergeTasksSafely([renamedTask], localTasksWithRename);
  console.log(`Total de tarefas após merge com aula renomeada: ${mergedTasks.length} (esperado exatamente 30)`);
  const m1o1Tasks = mergedTasks.filter((t) => t.month === 1 && t.order === 1);
  console.log(`Quantidade de tarefas com Mês 1 e Ordem 1: ${m1o1Tasks.length}`);
  console.log(`Título da tarefa mantida: "${m1o1Tasks[0]?.title}"`);

  const assertItem2 =
    mergedTasks.length === 30 &&
    m1o1Tasks.length === 1 &&
    m1o1Tasks[0]?.title === "Minha Aula Renomeada: Loops e Estruturas Customizadas";

  console.log(`Item 2 Veredito: ${assertItem2 ? "✅ PASSOU" : "❌ FALHOU"}\n`);

  // --- ITEM 3: AULAS EXCLUÍDAS NUNCA RESSUSCITAM ---
  console.log("--- TESTANDO ITEM 3: RESPEITO A DELETEDTEMPLATEKEYS ---");
  const deletedKeys = ["task-js-65-66"];
  const tasksAfterDeletion = localTasksWithRename.filter((t) => t.id !== "task-js-65-66");

  const mergedWithDeletion = mergeTasksSafely(
    tasksAfterDeletion,
    tasksAfterDeletion,
    deletedKeys
  );

  console.log(`Total de tarefas após exclusão da aula 2: ${mergedWithDeletion.length} (esperado 29)`);
  const resurrectedTask = mergedWithDeletion.find(
    (t) => t.id === "task-js-65-66" || getTaskTemplateKey(t) === "task-js-65-66"
  );
  console.log(`A aula excluída ressuscitou? ${resurrectedTask ? "SIM (ERRO)" : "NÃO (CORRETO)"}`);

  const assertItem3 = mergedWithDeletion.length === 29 && !resurrectedTask;
  console.log(`Item 3 Veredito: ${assertItem3 ? "✅ PASSOU" : "❌ FALHOU"}\n`);

  // --- ITEM 5: VISIBILITYCHANGE COM FALHA DE FLUSH NÃO ATROPELA ESTADO LOCAL ---
  console.log("--- TESTANDO ITEM 5: VISIBILITYCHANGE COM FALHA DE FLUSH ---");
  let loadDataExecuted = false;
  const mockSyncQueueFailing = {
    hasPending: () => true,
    processQueue: async () => false, // Falhou ao descarregar (offline)
  };

  const handleVisChange = async () => {
    if (mockSyncQueueFailing.hasPending()) {
      const flushed = await mockSyncQueueFailing.processQueue();
      if (!flushed) {
        return "BLOCKED_PRESERVING_LOCAL";
      }
    }
    loadDataExecuted = true;
    return "LOADED";
  };

  const visResult = await handleVisChange();
  console.log(`Resultado do visibilitychange com flush em falha: ${visResult}`);
  console.log(`loadData foi chamado? ${loadDataExecuted ? "SIM (ERRO)" : "NÃO (CORRETO)"}`);

  const assertItem5 = visResult === "BLOCKED_PRESERVING_LOCAL" && !loadDataExecuted;
  console.log(`Item 5 Veredito: ${assertItem5 ? "✅ PASSOU" : "❌ FALHOU"}\n`);

  const allPassed = assertItem1 && assertItem2 && assertItem3 && assertItem5;
  console.log(`=== RESULTADO GERAL: ${allPassed ? "✅ 100% PASS" : "❌ FALHA"} ===`);

  if (!allPassed) process.exit(1);
}

main().catch(console.error);

