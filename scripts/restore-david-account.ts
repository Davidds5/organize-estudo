import { prisma } from "../src/lib/prisma";
import { DEFAULT_MONTH_MODULES, DEFAULT_TASKS_SEED } from "../src/lib/default-curriculum";
import { INITIAL_TASKS_SEED } from "../src/lib/storage";
import * as fs from "fs";
import * as path from "path";

export {};

async function main() {
  console.log("=== RESTAURAÇÃO ADITIVA BLINDADA: CONTA DAVID SILVA ===");
  const email = process.env.TEST_EMAIL ?? 'demo@example.com';

  // 1. Localizar o usuário e seu estado inicial
  const user = await prisma.user.findUnique({
    where: { email },
    include: {
      months: true,
      tasks: { include: { subtasks: true } },
      studyRecords: true,
      preference: true,
    },
  });

  if (!user) {
    throw new Error(`Usuário ${email} não encontrado no banco!`);
  }

  console.log(`\nUsuário localizado: ${user.name} (${user.email}) | ID: ${user.id}`);
  console.log(`Estado Inicial -> Módulos: ${user.months.length} | Tarefas: ${user.tasks.length} | Registros: ${user.studyRecords.length}`);

  const initialMonth1 = user.months.find((m) => m.month === 1);
  if (!initialMonth1) {
    throw new Error("Mês 1 não encontrado para o usuário!");
  }

  console.log(`Mês 1 Existente: "${initialMonth1.title}"`);
  console.log(`Mês 1 userEdited: ${initialMonth1.userEdited}`);
  console.log(`Mês 1 updatedAt inicial: ${initialMonth1.updatedAt.toISOString()} (${initialMonth1.updatedAt.getTime()})`);

  // 2. CONDIÇÃO 1: Criar Snapshot (StudyBackup) e Exportar Backup JSON em disco
  console.log("\n--- PASSO 1: CRIANDO SNAPSHOT & BACKUP ANTES DA EXECUÇÃO ---");
  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
  const backupDir = path.join(process.cwd(), "backups");
  if (!fs.existsSync(backupDir)) {
    fs.mkdirSync(backupDir, { recursive: true });
  }

  const snapshotData = {
    exportedAt: new Date().toISOString(),
    user: {
      id: user.id,
      name: user.name,
      displayName: user.displayName,
      email: user.email,
      role: user.role,
      baseDays: user.baseDays,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    },
    months: user.months,
    tasks: user.tasks,
    studyRecords: user.studyRecords,
    preference: user.preference,
  };

  const backupFilePath = path.join(backupDir, `backup-david-${timestamp}.json`);
  fs.writeFileSync(backupFilePath, JSON.stringify(snapshotData, null, 2), "utf-8");
  console.log(`✅ Arquivo de backup JSON salvo em: ${backupFilePath}`);

  const dbBackup = await prisma.studyBackup.create({
    data: {
      userId: user.id,
      reason: "PRE_ADDITIVE_RESTORATION",
      data: snapshotData,
    },
  });
  console.log(`✅ Snapshot no banco de dados criado com sucesso! ID: ${dbBackup.id} (Razão: ${dbBackup.reason})`);

  // 3. CONDIÇÃO 2: Adicionar apenas os Módulos 2 a 6 e as tarefas correspondentes (NUNCA Mês 1)
  console.log("\n--- PASSO 2: RESTAURAÇÃO ADITIVA DOS MÓDULOS 2 A 6 ---");
  const targetMonths = DEFAULT_MONTH_MODULES.filter((m) => m.month >= 2 && m.month <= 6);
  const targetTasks = DEFAULT_TASKS_SEED.filter((t) => t.month >= 2 && t.month <= 6);

  console.log(`Módulos planejados para adição (M2 a M6): ${targetMonths.length}`);
  console.log(`Aulas planejadas para adição (M2 a M6): ${targetTasks.length}`);

  const existingMonthSet = new Set(user.months.map((m) => m.month));
  const existingTaskIds = new Set(user.tasks.map((t) => t.id));
  const existingTaskTitles = new Set(user.tasks.map((t) => t.title.trim().toLowerCase()));

  let monthsAdded = 0;
  for (const m of targetMonths) {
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
      monthsAdded++;
      console.log(` + Módulo Mês ${m.month} adicionado: "${m.title}"`);
    } else {
      console.log(` - Módulo Mês ${m.month} já existia (ignorado)`);
    }
  }

  let tasksAdded = 0;
  for (const t of targetTasks) {
    const tmpl = INITIAL_TASKS_SEED.find(
      (item) => item.month === t.month && item.week === t.week && item.order === t.order
    );
    const templateKey = tmpl ? tmpl.id : `task_m${t.month}_w${t.week}_ord${t.order}`;
    const deterministicId = `${templateKey}_${user.id}`;
    const alreadyExists =
      existingTaskIds.has(deterministicId) ||
      existingTaskTitles.has(t.title.trim().toLowerCase());

    if (!alreadyExists) {
      await prisma.studyTask.create({
        data: {
          id: deterministicId,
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
          isCustom: false,
          userEdited: false,
          subtasks:
            t.subtasks && t.subtasks.length > 0
              ? {
                  create: t.subtasks.map((st) => ({
                    title: st.title,
                    completed: false,
                  })),
                }
              : undefined,
        },
      });
      tasksAdded++;
    }
  }

  console.log(`\nResumo da inserção: ${monthsAdded} módulos adicionados, ${tasksAdded} tarefas adicionadas.`);

  // 4. CONDIÇÃO 6: SELECT de Verificação Final e Prova da Imutabilidade do Mês 1
  console.log("\n--- PASSO 3: SELECT DE VERIFICAÇÃO E PROVA DE IMUTABILIDADE ---");
  const finalUser = await prisma.user.findUnique({
    where: { email },
    include: {
      months: { orderBy: { month: "asc" } },
      tasks: { orderBy: [{ month: "asc" }, { order: "asc" }] },
      studyRecords: true,
      backups: true,
    },
  });

  if (!finalUser) throw new Error("Erro ao reler usuário final!");

  const finalMonth1 = finalUser.months.find((m) => m.month === 1);
  const tasksInMonth1 = finalUser.tasks.filter((t) => t.month === 1);

  console.log("\n=== CONTAGENS NO BANCO DE DADOS (SELECT) ===");
  console.log(`Total de Módulos (StudyMonth): ${finalUser.months.length}`);
  console.log(`Total de Tarefas (StudyTask): ${finalUser.tasks.length}`);
  console.log(`Total de Registros (StudyRecord): ${finalUser.studyRecords.length}`);
  console.log(`Total de Backups (StudyBackup): ${finalUser.backups.length}`);

  console.log("\n=== LISTA DE MÓDULOS CADASTRADOS ===");
  finalUser.months.forEach((m) => {
    console.log(`- Mês ${m.month}: "${m.title}" (userEdited: ${m.userEdited})`);
  });

  console.log("\n=== PROVA DA PRESERVAÇÃO INTEGRAL DO MÊS 1 ===");
  console.log(`Título Anterior: "${initialMonth1.title}"`);
  console.log(`Título Atual:    "${finalMonth1?.title}"`);
  console.log(`Título Idêntico: ${initialMonth1.title === finalMonth1?.title ? "✅ SIM" : "❌ NÃO"}`);

  console.log(`updatedAt Anterior: ${initialMonth1.updatedAt.toISOString()} (${initialMonth1.updatedAt.getTime()})`);
  console.log(`updatedAt Atual:    ${finalMonth1?.updatedAt.toISOString()} (${finalMonth1?.updatedAt.getTime()})`);
  console.log(`updatedAt Exatamente Idêntico: ${initialMonth1.updatedAt.getTime() === finalMonth1?.updatedAt.getTime() ? "✅ SIM" : "❌ NÃO"}`);

  console.log(`Tarefas no Mês 1: ${tasksInMonth1.length} (esperado 0 tarefas de template injetadas no Mês 1)`);
  console.log(`Mês 1 Sem Tarefas Injetadas: ${tasksInMonth1.length === 0 ? "✅ CONFIRMADO" : "❌ VIOLAÇÃO"}`);

  console.log("\n✅ RESTAURAÇÃO ADITIVA CONCLUÍDA COM SUCESSO TOTAL!");
}

main()
  .catch((err) => {
    console.error("Erro fatal na restauração:", err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

