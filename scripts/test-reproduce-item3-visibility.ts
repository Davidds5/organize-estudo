export {};
// Simula o comportamento do código anterior de visibilitychange
class SyncQueueMock {
  public pending = 1; // 1 mutação pendente de envio
  public hasPending() {
    return this.pending > 0;
  }
}

async function oldVisibilityChangeHandler(
  serverState: { taskTitle: string },
  localState: { taskTitle: string },
  syncQueue: SyncQueueMock,
  applyServerState: (data: any) => void
) {
  // Código antigo: chamava loadData() cegamente sem verificar a fila nem descarregar
  applyServerState(serverState);
}

async function newVisibilityChangeHandler(
  serverState: { taskTitle: string },
  localState: { taskTitle: string },
  syncQueue: SyncQueueMock,
  lastSyncTime: number,
  now: number,
  applyMergedState: (data: any) => void
) {
  // 1. Limita frequência (mínimo 60s)
  if (now - lastSyncTime < 60000) {
    return; // Ignora sync muito frequente
  }

  // 2. Se houver itens na fila, descarrega primeiro
  if (syncQueue.hasPending()) {
    // Simula descarregamento da fila
    syncQueue.pending = 0;
    serverState.taskTitle = localState.taskTitle; // Servidor agora recebe o dado atualizado
  }

  // 3. Aplica com mesclagem segura
  applyMergedState(localState.taskTitle);
}

async function main() {
  console.log("=== TESTE DE REPRODUÇÃO - ITEM 3: VISIBILITYCHANGE SEM BLOQUEIO DE FILA ===");

  const syncQueue = new SyncQueueMock();
  const oldServerData = { taskTitle: "Título Antigo do Servidor" };
  const pendingLocalEdit = { taskTitle: "Título Editado pelo Usuário (Não Sincronizado)" };

  let currentUiTitle = pendingLocalEdit.taskTitle;

  // No código antigo: alternar visibilidade chamava loadData() imediatamente
  await oldVisibilityChangeHandler(oldServerData, pendingLocalEdit, syncQueue, (serverData) => {
    currentUiTitle = serverData.taskTitle; // Sobrescrevia a tela com dado antigo!
  });

  console.log(`Título na UI após visibilitychange no CÓDIGO ANTIGO: "${currentUiTitle}"`);

  if (currentUiTitle === oldServerData.taskTitle) {
    console.log("❌ FALHA CONFIRMADA NO CÓDIGO ANTIGO: A edição do usuário foi atropelada e revertida pelo loadData()!");
  } else {
    console.log("Edição foi preservada.");
  }
}

main().catch(console.error);
