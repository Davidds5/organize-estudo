import { prisma } from "../src/lib/prisma";

async function main() {
  console.log("=== BENCHMARK DE CADASTRO COM TEMPLATE (ITEM 1 FIX) ===");
  const baseUrl = "http://localhost:3000";
  const createdEmails: string[] = [];

  // 1. 20 Cadastros em Sequência
  console.log("\n[1/2] Executando 20 cadastros em sequência com startTemplate: 'standard'...");
  let seqSuccess = 0;
  for (let i = 1; i <= 20; i++) {
    const email = `test-seq-${Date.now()}-${i}@test.com`;
    createdEmails.push(email);

    const start = Date.now();
    const res = await fetch(`${baseUrl}/api/auth/cadastro`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-forwarded-for": `10.0.1.${i}`,
      },
      body: JSON.stringify({
        name: `User Seq ${i}`,
        displayName: `UserSeq${i}`,
        email,
        password: "Password123!",
        acceptedTerms: true,
        startTemplate: "standard",
      }),
    });
    const elapsed = Date.now() - start;
    const data = await res.json().catch(() => ({}));

    if (res.ok && (res.status === 200 || res.status === 201)) {
      seqSuccess++;
      process.stdout.write(`.` );
    } else {
      console.log(`\n❌ Falha no cadastro seq #${i}: Status ${res.status}`, data);
    }
  }
  console.log(`\nResultado Sequencial: ${seqSuccess}/20 concluídos com sucesso!`);

  // 2. 5 Cadastros em Paralelo
  console.log("\n[2/2] Executando 5 cadastros simultâneos (paralelos) com startTemplate: 'standard'...");
  const parPromises = [];
  for (let i = 1; i <= 5; i++) {
    const email = `test-par-${Date.now()}-${i}@test.com`;
    createdEmails.push(email);

    parPromises.push(
      fetch(`${baseUrl}/api/auth/cadastro`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-forwarded-for": `10.0.2.${i}`,
        },
        body: JSON.stringify({
          name: `User Par ${i}`,
          displayName: `UserPar${i}`,
          email,
          password: "Password123!",
          acceptedTerms: true,
          startTemplate: "standard",
        }),
      }).then(async (res) => {
        const data = await res.json().catch(() => ({}));
        return { status: res.status, ok: res.ok, email, data };
      })
    );
  }

  const parResults = await Promise.all(parPromises);
  let parSuccess = 0;
  for (const r of parResults) {
    if (r.ok && (r.status === 200 || r.status === 201)) {
      parSuccess++;
    } else {
      console.log(`❌ Falha no cadastro paralelo: ${r.status}`, r.data);
    }
  }
  console.log(`Resultado Paralelo: ${parSuccess}/5 concluídos com sucesso!`);

  // 3. Validação dos dados criados (módulos, tarefas, subtarefas)
  console.log("\n--- VALIDAÇÃO DE INTEGRIDADE NO BANCO DE DADOS ---");
  const sampleEmail = createdEmails[0];
  const sampleUser = await prisma.user.findUnique({
    where: { email: sampleEmail },
    include: {
      months: true,
      tasks: { include: { subtasks: true } },
    },
  });

  console.log(`Usuário de amostra (${sampleEmail}):`);
  console.log(`- Módulos criados: ${sampleUser?.months.length} (esperado 6)`);
  console.log(`- Tarefas criadas: ${sampleUser?.tasks.length} (esperado 30)`);
  const totalSubtasks = sampleUser?.tasks.reduce((acc, t) => acc + t.subtasks.length, 0) || 0;
  console.log(`- Subtarefas criadas: ${totalSubtasks} (esperado 13)`);

  const allPassed =
    seqSuccess === 20 &&
    parSuccess === 5 &&
    sampleUser?.months.length === 6 &&
    sampleUser?.tasks.length === 30;

  console.log(`\nVeredito do Teste Item 1: ${allPassed ? "✅ PASSOU COM 100% DE SUCESSO" : "❌ FALHA"}`);

  // 4. Limpeza rigorosa
  console.log("\n--- LIMPEZA DE TODAS AS CONTAS DE TESTE ---");
  for (const em of createdEmails) {
    const u = await prisma.user.findUnique({ where: { email: em } });
    if (u) {
      await prisma.studySubtask.deleteMany({ where: { task: { userId: u.id } } });
      await prisma.studyTask.deleteMany({ where: { userId: u.id } });
      await prisma.studyMonth.deleteMany({ where: { userId: u.id } });
      await prisma.user.delete({ where: { id: u.id } });
    }
  }
  console.log("Limpeza concluída.");
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
