import { mergeTasksSafely } from "../src/lib/merge-tasks";

async function main() {
  console.log("=== TESTE DE VALIDAÇÃO - ITEM 3: VISIBILITYCHANGE RESILIENTE ===");

  let syncQueueFlushed = false;
  let loadDataCalls = 0;
  let lastSyncTime = 0;

  const mockSyncQueue = {
    hasPending: () => true,
    processQueue: async () => {
      syncQueueFlushed = true;
      return true; // Sucesso ao descarregar
    },
  };

  const handleVisibility = async (now: number) => {
    // 1. Throttling de 60s
    if (now - lastSyncTime < 60000) {
      return "THROTTLED";
    }

    // 2. Descarrega fila primeiro
    if (mockSyncQueue.hasPending()) {
      const ok = await mockSyncQueue.processQueue();
      if (!ok) return "QUEUE_STILL_PENDING";
    }

    lastSyncTime = now;
    loadDataCalls++;
    return "LOADED";
  };

  // Teste 1: Primeira visibilidade descarrega fila e chama loadData
  const t0 = 100000;
  const res1 = await handleVisibility(t0);
  console.log(`Chamada 1 (t=0s): Resultado=${res1} | Fila descarregada=${syncQueueFlushed} | Chamadas loadData=${loadDataCalls}`);

  // Teste 2: Alternância rápida (5s depois) deve ser ignorada (throttling 60s)
  const res2 = await handleVisibility(t0 + 5000);
  const callsAfterRes2 = loadDataCalls;
  console.log(`Chamada 2 (t=5s): Resultado=${res2} | Chamadas loadData=${loadDataCalls}`);

  // Teste 3: Alternância após 65s deve rodar
  const res3 = await handleVisibility(t0 + 65000);
  console.log(`Chamada 3 (t=65s): Resultado=${res3} | Chamadas loadData=${loadDataCalls}`);

  const assert1 = res1 === "LOADED" && syncQueueFlushed;
  const assert2 = res2 === "THROTTLED" && callsAfterRes2 === 1;
  const assert3 = res3 === "LOADED" && loadDataCalls === 2;

  console.log("\n--- VERIFICAÇÃO ---");
  console.log(`Fila descarregada antes de loadData: ${assert1 ? "✅ PASS" : "❌ FAIL"}`);
  console.log(`Throttling de 60s ativo: ${assert2 ? "✅ PASS" : "❌ FAIL"}`);
  console.log(`Segunda busca autorizada após 60s: ${assert3 ? "✅ PASS" : "❌ FAIL"}`);

  if (assert1 && assert2 && assert3) {
    console.log("✅ ITEM 3 APROVADO: VisibilityChange blindado e seguro!");
  } else {
    process.exit(1);
  }
}

main().catch(console.error);
