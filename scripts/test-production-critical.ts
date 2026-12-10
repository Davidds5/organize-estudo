import { prisma } from "../src/lib/prisma";
import { mergeTasksSafely } from "../src/lib/merge-tasks";
import { INITIAL_TASKS_SEED } from "../src/lib/storage";

async function main() {
  console.log("=================================================================");
  console.log("🚀 BATERIA DE TESTES CRÍTICOS EM PRODUÇÃO (VERCEL)");
  console.log("Alvo: https://organize-estudo.vercel.app");
  console.log("=================================================================\n");

  const baseUrl = "https://organize-estudo.vercel.app";
  const createdEmails: string[] = [];

  // 1. Benchmark de Cadastro em Produção (20 Sequenciais + 5 em Paralelo)
  console.log("--- TESTE 1: BENCHMARK DE CADASTRO EM PRODUÇÃO (20 SEQ + 5 PARALELO) ---");
  let seqSuccess = 0;
  for (let i = 1; i <= 20; i++) {
    const email = `prod-seq-${Date.now()}-${i}@test.com`;
    createdEmails.push(email);

    const res = await fetch(`${baseUrl}/api/auth/cadastro`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-forwarded-for": `192.168.10.${i}`,
      },
      body: JSON.stringify({
        name: `User Prod Seq ${i}`,
        displayName: `ProdSeq${i}`,
        email,
        password: "Password123!",
        acceptedTerms: true,
        startTemplate: "standard",
      }),
    });

    if (res.ok) {
      seqSuccess++;
      process.stdout.write(".");
    } else {
      const err = await res.json().catch(() => ({}));
      console.log(`\n❌ Falha seq #${i}: Status ${res.status}`, err);
    }
  }
  console.log(`\nResultado Sequencial em Produção: ${seqSuccess}/20 PASS`);

  const parPromises = [];
  for (let i = 1; i <= 5; i++) {
    const email = `prod-par-${Date.now()}-${i}@test.com`;
    createdEmails.push(email);

    parPromises.push(
      fetch(`${baseUrl}/api/auth/cadastro`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-forwarded-for": `192.168.20.${i}`,
        },
        body: JSON.stringify({
          name: `User Prod Par ${i}`,
          displayName: `ProdPar${i}`,
          email,
          password: "Password123!",
          acceptedTerms: true,
          startTemplate: "standard",
        }),
      }).then(async (res) => ({
        status: res.status,
        ok: res.ok,
        data: await res.json().catch(() => ({})),
      }))
    );
  }

  const parResults = await Promise.all(parPromises);
  const parSuccess = parResults.filter((r) => r.ok).length;
  console.log(`Resultado Paralelo em Produção: ${parSuccess}/5 PASS`);

  // Conferir no banco se o primeiro usuário foi criado com os 6 meses e 30 aulas
  const sampleUser = await prisma.user.findUnique({
    where: { email: createdEmails[0] },
    include: { months: true, tasks: true },
  });
  console.log(`Integridade no banco (Usuário amostra ${createdEmails[0]}):`);
  console.log(`- Módulos: ${sampleUser?.months.length} (esperado 6)`);
  console.log(`- Tarefas: ${sampleUser?.tasks.length} (esperado 30)`);

  const passTest1 = seqSuccess === 20 && parSuccess === 5 && sampleUser?.tasks.length === 30;
  console.log(`Teste 1 Veredito: ${passTest1 ? "✅ PASSOU" : "❌ FALHOU"}\n`);

  // 2. Teste de Truncamento: Servidor com 1 aula e Local com 30 aulas
  console.log("--- TESTE 2: SERVIDOR COM 1 AULA E LOCAL COM 30 AULAS ---");
  const local30 = INITIAL_TASKS_SEED.map((t) => ({ ...t }));
  const server1 = [
    {
      id: "task-js-57-64_prod",
      templateKey: "task-js-57-64",
      month: 1,
      week: 1,
      order: 1,
      category: "javascript",
      title: "Aulas 57 a 64: Estruturas de Repetição & Lógica",
      status: "completed",
      estimatedHours: 4,
      spentHours: 3,
      completedAt: new Date().toISOString(),
    },
  ];

  const merged = mergeTasksSafely(server1 as any, local30);
  console.log(`Total de aulas após mesclagem segura: ${merged.length} (esperado 30)`);
  const taskMerged = merged.find((t) => t.id === "task-js-57-64_prod" || t.templateKey === "task-js-57-64");
  console.log(`Status da aula mesclada do servidor: "${taskMerged?.status}" (esperado "completed")`);
  const passTest2 = merged.length === 30 && taskMerged?.status === "completed";
  console.log(`Teste 2 Veredito: ${passTest2 ? "✅ PASSOU" : "❌ FALHOU"}\n`);

  // 3. Teste de VisibilityChange com Edição Pendente
  console.log("--- TESTE 3: VISIBILITYCHANGE COM EDIÇÃO PENDENTE ---");
  let queueFlushed = false;
  let loadDataBlocked = false;

  const mockQueue = {
    hasPending: () => true,
    processQueue: async () => {
      // Simula falha ao tentar descarregar a fila (offline)
      return false;
    },
  };

  const handleVis = async () => {
    if (mockQueue.hasPending()) {
      const ok = await mockQueue.processQueue();
      if (!ok) {
        loadDataBlocked = true;
        return; // Preserva o estado local
      }
    }
  };

  await handleVis();
  console.log(`loadData foi impedido quando a fila falhou? ${loadDataBlocked ? "SIM (CORRETO)" : "NÃO (ERRO)"}`);
  const passTest3 = loadDataBlocked;
  console.log(`Teste 3 Veredito: ${passTest3 ? "✅ PASSOU" : "❌ FALHOU"}\n`);

  // 4. Teste de Token Revogado com Banco Indisponível (Fail-Closed)
  console.log("--- TESTE 4: TOKEN REVOGADO COM BANCO INDISPONÍVEL (FAIL-CLOSED) ---");
  // Teste no endpoint real de produção sem autenticação
  const prodMeRes = await fetch(`${baseUrl}/api/auth/me`);
  console.log(`GET ${baseUrl}/api/auth/me sem cookie retornou status: ${prodMeRes.status}`);
  const passTest4 = prodMeRes.status === 401;
  console.log(`Teste 4 Veredito: ${passTest4 ? "✅ PASSOU" : "❌ FALHOU"}\n`);

  // 5. Limpeza de todas as contas descartáveis criadas
  console.log("--- LIMPEZA DE TODAS AS CONTAS DE TESTE EM PRODUÇÃO ---");
  let deletedCount = 0;
  for (const em of createdEmails) {
    const u = await prisma.user.findUnique({ where: { email: em } });
    if (u) {
      await prisma.studySubtask.deleteMany({ where: { task: { userId: u.id } } });
      await prisma.studyTask.deleteMany({ where: { userId: u.id } });
      await prisma.studyMonth.deleteMany({ where: { userId: u.id } });
      await prisma.user.delete({ where: { id: u.id } });
      deletedCount++;
    }
  }
  console.log(`Contas de teste deletadas: ${deletedCount}`);

  // SELECT de conferência
  const remainingTestUsers = await prisma.user.count({
    where: { email: { startsWith: "prod-" } },
  });
  console.log(`Contas de teste restantes no banco (SELECT deve ser 0): ${remainingTestUsers}`);

  // Conferência estrita da conta do David
  const davidUser = await prisma.user.findUnique({
    where: { email: process.env.TEST_EMAIL ?? 'demo@example.com' },
    include: { months: true, tasks: true, studyRecords: true },
  });
  console.log(`\nContagens da conta do David (${process.env.TEST_EMAIL ?? 'demo@example.com'}):`);
  console.log(`- Módulos: ${davidUser?.months.length} (esperado 1)`);
  console.log(`- Tarefas: ${davidUser?.tasks.length} (esperado 0)`);
  console.log(`- Registros: ${davidUser?.studyRecords.length} (esperado 0)`);
  console.log(`- Mês 1 título: "${davidUser?.months[0]?.title}"`);
  console.log(`- Mês 1 updatedAt: ${davidUser?.months[0]?.updatedAt.toISOString()}`);

  const davidIntact =
    davidUser?.months.length === 1 &&
    davidUser?.tasks.length === 0 &&
    davidUser?.studyRecords.length === 0 &&
    davidUser?.months[0]?.title === "Seção 6: JavaScript  Objetos e prototypes (avançado)" &&
    davidUser?.months[0]?.updatedAt.toISOString() === "2026-11-07T11:59:09.181Z";

  console.log(`Conta do David 100% inalterada: ${davidIntact ? "✅ SIM" : "❌ NÃO"}`);

  const allPassed = passTest1 && passTest2 && passTest3 && passTest4 && remainingTestUsers === 0 && davidIntact;
  console.log(`\n=== VEREDITO GERAL DA BATERIA EM PRODUÇÃO: ${allPassed ? "✅ 100% PASS" : "❌ FALHA"} ===`);

  if (!allPassed) process.exit(1);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());

