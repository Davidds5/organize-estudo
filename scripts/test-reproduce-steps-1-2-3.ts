import { INITIAL_TASKS_SEED } from "../src/lib/storage";

// Simula o comportamento do código anterior de mergeTasksSafely
function oldMergeTasks(serverTasks: any[], localTasks: any[]) {
  const result: any[] = [];
  const safeLocal = localTasks || [];
  const safeServer = serverTasks || [];

  for (const loc of safeLocal) {
    result.push({ ...loc });
  }

  // No código anterior, verificava se a tarefa do template já estava presente pelo título!
  for (const tmpl of INITIAL_TASKS_SEED) {
    const alreadyPresent = result.some(
      (r) => (r.title || "").trim().toLowerCase() === (tmpl.title || "").trim().toLowerCase()
    );
    if (!alreadyPresent) {
      result.push({ ...tmpl });
    }
  }

  return result;
}

async function main() {
  console.log("=== TESTE DE REPRODUÇÃO - PASSOS 1, 2 E 3 (FALHA NO CÓDIGO ANTERIOR) ===");

  // Cenário 1: Usuário renomeou a aula 1 do template
  const renamedTask = {
    id: "task-js-57-64_user123",
    month: 1,
    week: 1,
    order: 1,
    title: "Minha Aula Renomeada: Loops e Estruturas Customizadas", // Renomeada!
    status: "in_progress",
    userEdited: true,
  };

  const oldMerged = oldMergeTasks([renamedTask], [renamedTask]);
  console.log(`\nCenário 1 (Renomear Aula):`);
  console.log(`Tarefas no resultado com lógica antiga: ${oldMerged.length}`);
  const matchingMonth1Order1 = oldMerged.filter((t) => t.month === 1 && t.order === 1);
  console.log(`Tarefas com Mês 1 e Ordem 1 após merge: ${matchingMonth1Order1.length}`);
  matchingMonth1Order1.forEach((t) => console.log(` - "${t.title}" (id: ${t.id})`));

  if (matchingMonth1Order1.length > 1) {
    console.log("❌ FALHA CONFIRMADA (Item 2): A aula renomeada DUPLICOU porque a busca comparava títulos em vez de templateKey!");
  }

  // Cenário 2: Usuário excluiu a aula 'task-js-65-66'
  console.log(`\nCenário 2 (Excluir Aula):`);
  const tasksWithoutDeleted = oldMerged.filter((t) => t.id !== "task-js-65-66");
  const reMerged = oldMergeTasks(tasksWithoutDeleted, tasksWithoutDeleted);
  const resurrected = reMerged.find((t) => t.id === "task-js-65-66" || t.title.includes("Aulas 65 e 66"));
  console.log(`Aula excluída ressuscitou no merge: ${resurrected ? "❌ SIM (FALHA Item 3)" : "NÃO"}`);
}

main().catch(console.error);

