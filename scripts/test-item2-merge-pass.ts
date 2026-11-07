import { INITIAL_TASKS_SEED } from "../src/lib/storage";
import type { StudyTask } from "../src/types";
import { mergeTasksSafely } from "../src/lib/merge-tasks";

async function main() {
  console.log("=== TESTE DE VALIDAÇÃO - ITEM 2: MESCLAGEM INTELIGENTE (SEM TRUNCAMENTO) ===");

  // Cenário: Usuário tem 30 tarefas no aparelho local
  const localTasks: StudyTask[] = INITIAL_TASKS_SEED.map((t) => ({
    ...t,
  }));

  // No servidor, existe apenas 1 tarefa persistida (marcada como completed)
  const serverTasks: StudyTask[] = [
    {
      id: "task-js-57-64_user123",
      month: 1,
      week: 1,
      category: "javascript",
      title: "Aulas 57 a 64: Estruturas de Repetição & Lógica",
      description: "NodeList...",
      status: "completed",
      order: 1,
      estimatedHours: 4,
      spentHours: 2,
      subtasks: [],
      completedAt: new Date().toISOString(),
    },
  ];

  console.log(`Tarefas locais no aparelho: ${localTasks.length}`);
  console.log(`Tarefas no servidor: ${serverTasks.length}`);

  const merged = mergeTasksSafely(serverTasks, localTasks);
  console.log(`Tarefas após mergeTasksSafely: ${merged.length}`);

  const task1 = merged.find((t) => t.title.includes("Aulas 57 a 64"));
  console.log(`- Tarefa 1 status após merge: "${task1?.status}" (esperado "completed")`);
  console.log(`- Tarefa 1 id após merge: "${task1?.id}" (esperado id do servidor)`);

  const has30 = merged.length === 30;
  const statusOk = task1?.status === "completed";

  console.log(`\nVerificação de 30 itens: ${has30 ? "✅ PASS" : "❌ FAIL"}`);
  console.log(`Verificação de mesclagem do item do servidor: ${statusOk ? "✅ PASS" : "❌ FAIL"}`);

  if (has30 && statusOk) {
    console.log("✅ ITEM 2 APROVADO: Truncamento eliminado com sucesso!");
  } else {
    process.exit(1);
  }
}

main().catch(console.error);
