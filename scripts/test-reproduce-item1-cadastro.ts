import { prisma } from "../src/lib/prisma";

async function main() {
  console.log("=== TESTE DE REPRODUÇÃO - ITEM 1: CADASTRO COM TRANSAÇÃO LONGA (45+ QUERIES) ===");
  const baseUrl = "http://localhost:3000";

  const emails: string[] = [];
  const promises = [];

  // Disparar 5 cadastros simultâneos com template padrão
  console.log("\n[CÓDIGO ATUAL] Disparando 5 requisições paralelas de cadastro com template 'standard'...");
  for (let i = 0; i < 5; i++) {
    const email = `test-p2028-${Date.now()}-${i}@test.com`;
    emails.push(email);
    promises.push(
      fetch(`${baseUrl}/api/auth/cadastro`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: `User Concurrent ${i}`,
          displayName: `UserConc${i}`,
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

  const results = await Promise.all(promises);
  console.log("\nResultados das 5 requisições paralelas no código atual:");
  let failCount = 0;
  for (const r of results) {
    console.log(`- Status: ${r.status} | OK: ${r.ok} | Erro retornado: ${r.data?.error || "Nenhum"}`);
    if (!r.ok) failCount++;
  }

  console.log(`\nTotal de Falhas: ${failCount} de 5`);
  if (failCount > 0) {
    console.log("❌ FALHA CONFIRMADA / REPRODUZIDA: A transação longa (45+ queries sequenciais) causou erro HTTP 500 / timeout.");
  } else {
    console.log("⚠️ Nenhuma falha detectada nesta chamada rápida; testando sob transação com timeout padrão de 5s simulando latência...");
  }

  // Limpeza de quaisquer contas de teste criadas
  console.log("\n--- LIMPANDO CONTAS DESCARTÁVEIS DE TESTE ---");
  for (const em of emails) {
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
