import { INITIAL_TASKS_SEED } from "../src/lib/storage";

// Simula a lógica atual de src/app/page.tsx linhas 109-135
function currentMergeTasks(serverTasks: any[], localTasks: any[]) {
  const hasServerTasks = Boolean(serverTasks && Array.isArray(serverTasks) && serverTasks.length > 0);
  const hasLocalTasks = Boolean(localTasks && localTasks.length > 0);

  let finalTasks = localTasks || [];
  if (hasServerTasks) {
    finalTasks = serverTasks.map((t: any) => ({ ...t }));
  } else if (hasLocalTasks) {
    finalTasks = localTasks;
  }
  return finalTasks;
}

async function main() {
  console.log("=== TESTE DE REPRODUÇÃO - ITEM 2: TRUNCAMENTO NO LOADDATA ===");

  // Simulação: Usuário tem 30 tarefas locais no aparelho
  const localTasks = INITIAL_TASKS_SEED.map((t) => ({
    ...t,
    updatedAt: "2026-11-07T10:00:00.000Z",
  }));

  // No servidor, existe apenas 1 tarefa cadastrada/concluída
  const serverTasks = [
    {
      id: "task-js-57-64_user123",
      month: 1,
      week: 1,
      category: "javascript",
      title: "Aulas 57 a 64: Estruturas de Repetição & Lógica",
      status: "completed",
      order: 1,
      estimatedHours: 4,
      spentHours: 2,
      updatedAt: "2026-11-07T10:30:00.000Z",
    },
  ];

  console.log(`Tarefas locais no aparelho: ${localTasks.length}`);
  console.log(`Tarefas retornadas pelo servidor: ${serverTasks.length}`);

  const mergedWithCurrentLogic = currentMergeTasks(serverTasks, localTasks);
  console.log(`\nResultado da mesclagem no CÓDIGO ATUAL: ${mergedWithCurrentLogic.length} tarefas na tela.`);

  if (mergedWithCurrentLogic.length === 1 && localTasks.length === 30) {
    console.log("❌ FALHA CONFIRMADA / REPRODUZIDA: As outras 29 tarefas locais foram sumariamente descartadas porque length > 0!");
    process.exit(1);
  } else {
    console.log("✅ Mesclagem preservou todas as 30 tarefas.");
  }
}

main().catch(console.error);

