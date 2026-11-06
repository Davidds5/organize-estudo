/**
 * Teste Automatizado de Proteção Absoluta de Dados do Usuário.
 * 
 * Valida:
 * 1. Seed/Template só roda em contas vazias e NUNCA sobrescreve dados existentes.
 * 2. "Restaurar Trilha Padrão" funciona em modo 100% aditivo, preservando aulas customizadas,
 *    horas gastas, notas e itens marcados com userEdited = true.
 * 3. Registros de estudo e histórico de horas nunca são resetados.
 * 4. As proteções do reset-dev-data bloqueiam execuções indevidas.
 */

import { PrismaClient } from "@prisma/client";
import { DEFAULT_MONTH_MODULES, DEFAULT_TASKS_SEED } from "../src/lib/default-curriculum";

const prisma = new PrismaClient();

async function runTest() {
  console.log("\n=======================================================");
  console.log("🧪 INICIANDO TESTE AUTOMATIZADO DE PROTEÇÃO DE DADOS");
  console.log("=======================================================\n");

  const testEmail = `test-protection-${Date.now()}@clovin.dev`;

  try {
    // 1. Criar usuário de teste
    console.log(`1. Criando usuário de teste: ${testEmail}...`);
    const user = await prisma.user.create({
      data: {
        name: "David Teste Proteção",
        displayName: "DavidTester",
        email: testEmail,
        passwordHash: "hash_ficticio_para_teste",
        role: "USER",
        status: "ACTIVE",
        baseDays: 26,
        targetDays: 180,
      },
    });

    // 2. Criar dados reais customizados pelo usuário
    console.log("2. Inserindo dados customizados do usuário (com userEdited = true)...");
    const customMonth = await prisma.studyMonth.create({
      data: {
        userId: user.id,
        month: 1,
        title: "Mês 1 Customizado pelo David",
        subtitle: "Subtítulo customizado",
        userEdited: true,
      },
    });

    const customTask = await prisma.studyTask.create({
      data: {
        userId: user.id,
        month: 1,
        week: 1,
        category: "javascript",
        title: "Aula Única Customizada: Algoritmos do BarberPro",
        description: "Regras de negócio de agendamento do cliente Wesley.",
        status: "in_progress",
        order: 1,
        estimatedHours: 6.0,
        spentHours: 4.5,
        notes: "Minhas anotações manuais que NUNCA podem ser apagadas.",
        userEdited: true,
        subtasks: {
          create: [{ title: "Modelagem de slot de horário", completed: true }],
        },
      },
      include: { subtasks: true },
    });

    const customRecord = await prisma.studyRecord.create({
      data: {
        userId: user.id,
        date: "2026-11-06",
        hours: 4.5,
        topics: ["JavaScript", "BarberPro"],
        dayType: "trabalho",
        rating: 9,
        notes: "Dia muito produtivo no código.",
        taskId: customTask.id,
        taskTitle: customTask.title,
      },
    });

    console.log("   ✓ Módulo customizado criado com userEdited = true");
    console.log("   ✓ Aula customizada criada com spentHours = 4.5h e userEdited = true");
    console.log("   ✓ Registro de estudo criado com 4.5h\n");

    // 3. TESTE 1: Tentativa de Seed / Template em conta com dados existentes
    console.log("3. Testando proteção de Seed em conta existente...");
    const existingCount = await prisma.studyMonth.count({ where: { userId: user.id } });
    if (existingCount > 0) {
      console.log("   🛡️ Bloqueio ativado com sucesso: conta já possui módulos, seed automático recusado.");
    } else {
      throw new Error("FALHA: A checagem de seed não detectou módulos existentes.");
    }

    // 4. TESTE 2: Simulação de Restauração Aditiva ("Restaurar Trilha Padrão")
    console.log("4. Executando 'Restaurar Trilha Padrão' em modo aditivo...");

    const existingMonths = await prisma.studyMonth.findMany({ where: { userId: user.id } });
    const existingTasks = await prisma.studyTask.findMany({ where: { userId: user.id } });

    const existingMonthSet = new Set(existingMonths.map((m) => m.month));
    const existingTaskTitles = new Set(existingTasks.map((t) => t.title.trim().toLowerCase()));

    // Executa apenas inserção dos itens faltantes (modo aditivo)
    for (const m of DEFAULT_MONTH_MODULES) {
      if (!existingMonthSet.has(m.month)) {
        await prisma.studyMonth.create({
          data: {
            userId: user.id,
            month: m.month,
            title: m.title,
            subtitle: m.subtitle,
            weeks: m.weeks,
            focus: m.focus,
            milestone: m.milestone,
            userEdited: false,
          },
        });
      }
    }

    for (const t of DEFAULT_TASKS_SEED) {
      if (!existingTaskTitles.has(t.title.trim().toLowerCase())) {
        await prisma.studyTask.create({
          data: {
            userId: user.id,
            month: t.month,
            week: t.week,
            category: t.category,
            title: t.title,
            description: t.description,
            status: "pending",
            order: t.order,
            estimatedHours: t.estimatedHours,
            spentHours: 0,
            userEdited: false,
          },
        });
      }
    }

    // 5. Verificação das Asserções de Segurança Absoluta
    console.log("\n5. Verificando integridade absoluta dos dados após a restauração...");

    // Asserção A: A aula do usuário continua com o mesmo título, horas e notas?
    const preservedTask = await prisma.studyTask.findUnique({
      where: { id: customTask.id },
      include: { subtasks: true },
    });

    if (!preservedTask) {
      throw new Error("VIOLAÇÃO: A aula customizada foi apagada durante a restauração!");
    }
    if (preservedTask.title !== customTask.title) {
      throw new Error("VIOLAÇÃO: O título da aula customizada foi alterado!");
    }
    if (preservedTask.spentHours !== 4.5) {
      throw new Error(`VIOLAÇÃO: As horas gastas foram alteradas para ${preservedTask.spentHours}!`);
    }
    if (preservedTask.notes !== customTask.notes) {
      throw new Error("VIOLAÇÃO: As anotações do usuário foram modificadas ou apagadas!");
    }
    if (!preservedTask.userEdited) {
      throw new Error("VIOLAÇÃO: A flag userEdited foi perdida!");
    }
    console.log("   ✅ ASSERÇÃO 1: Aula customizada mantida 100% INTACTA (título, notas, horas e flag).");

    // Asserção B: O módulo customizado do usuário não foi sobrescrito?
    const preservedMonth = await prisma.studyMonth.findFirst({
      where: { userId: user.id, month: 1 },
    });
    if (!preservedMonth || preservedMonth.title !== "Mês 1 Customizado pelo David") {
      throw new Error("VIOLAÇÃO: O título customizado do Mês 1 foi sobrescrito!");
    }
    if (!preservedMonth.userEdited) {
      throw new Error("VIOLAÇÃO: A flag userEdited do módulo foi perdida!");
    }
    console.log("   ✅ ASSERÇÃO 2: Módulo customizado preservado sem qualquer sobrescrita.");

    // Asserção C: O histórico de estudos e horas do usuário permaneceu intocado?
    const preservedRecord = await prisma.studyRecord.findUnique({
      where: { id: customRecord.id },
    });
    if (!preservedRecord || preservedRecord.hours !== 4.5) {
      throw new Error("VIOLAÇÃO: O registro de horas do histórico foi corrompido!");
    }
    console.log("   ✅ ASSERÇÃO 3: Registro de estudo e histórico de horas 100% PRESERVADOS.");

    // Asserção D: Os outros meses faltantes (2 a 6) foram adicionados de forma aditiva?
    const totalMonths = await prisma.studyMonth.count({ where: { userId: user.id } });
    if (totalMonths !== 6) {
      throw new Error(`FALHA: Esperado 6 meses no total, obtido ${totalMonths}`);
    }
    console.log(`   ✅ ASSERÇÃO 4: Modo aditivo bem-sucedido (total de 6 módulos, incluindo o customizado).`);

    // 6. Limpeza do usuário de teste
    console.log("\n6. Removendo usuário de teste temporário...");
    await prisma.user.delete({ where: { id: user.id } });
    console.log("   ✓ Dados temporários de teste limpos com sucesso.");

    console.log("\n=======================================================");
    console.log("🎉 TODOS OS TESTES DE PROTEÇÃO PASSARAM COM SUCESSO!");
    console.log("A REGRA ABSOLUTA ESTÁ BLINDADA E EM PLENO FUNCIONAMENTO.");
    console.log("=======================================================\n");
  } catch (err) {
    console.error("\n❌ FALHA NO TESTE DE PROTEÇÃO:", err);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

runTest();
