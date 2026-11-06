import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { DEFAULT_MONTH_MODULES, DEFAULT_TASKS_SEED } from "@/lib/default-curriculum";

export const dynamic = "force-dynamic";
export const revalidate = 0;

/**
 * GET: Retorna um resumo prévio do que será adicionado no modo aditivo,
 * garantindo total transparência ao usuário antes da confirmação.
 */
export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  try {
    const existingMonths = await prisma.studyMonth.findMany({
      where: { userId: session.userId },
    });

    const existingTasks = await prisma.studyTask.findMany({
      where: { userId: session.userId },
    });

    const existingMonthSet = new Set(existingMonths.map((m) => m.month));
    const existingTaskTitles = new Set(existingTasks.map((t) => t.title.trim().toLowerCase()));

    const missingMonths = DEFAULT_MONTH_MODULES.filter((m) => !existingMonthSet.has(m.month));
    const missingTasks = DEFAULT_TASKS_SEED.filter(
      (t) => !existingTaskTitles.has(t.title.trim().toLowerCase())
    );

    const userEditedCount = existingTasks.filter((t) => t.userEdited).length;

    return NextResponse.json({
      ok: true,
      summary: {
        missingMonthsCount: missingMonths.length,
        missingTasksCount: missingTasks.length,
        existingMonthsCount: existingMonths.length,
        existingTasksCount: existingTasks.length,
        userEditedCount,
        willAddMonths: missingMonths.map((m) => m.title),
        willAddTasks: missingTasks.map((t) => t.title),
        message:
          "Modo aditivo: Aulas e módulos existentes NUNCA serão sobrescritos ou apagados. Apenas itens faltantes serão adicionados.",
      },
    });
  } catch (err: unknown) {
    console.error("Erro ao obter resumo da trilha padrão:", err);
    return NextResponse.json(
      { error: "Erro ao gerar resumo da trilha padrão" },
      { status: 500 }
    );
  }
}

/**
 * POST: Modo 100% Aditivo de Restauração da Trilha Padrão.
 * REGRA ABSOLUTA: Nunca apaga, sobrescreve ou modifica dados existentes do usuário.
 * Apenas insere os módulos ou aulas faltantes.
 */
export async function POST() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const rate = await checkRateLimit(`curriculum:reset:${session.userId}`, 10, 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Muitas requisições. Aguarde ${rate.retryAfterSeconds}s.` },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } }
    );
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      // 1. Busca meses e aulas existentes do usuário
      const existingMonths = await tx.studyMonth.findMany({
        where: { userId: session.userId },
      });

      const existingTasks = await tx.studyTask.findMany({
        where: { userId: session.userId },
        include: { subtasks: true },
      });

      const existingMonthSet = new Set(existingMonths.map((m) => m.month));
      const existingTaskTitles = new Set(existingTasks.map((t) => t.title.trim().toLowerCase()));

      let addedMonthsCount = 0;
      let addedTasksCount = 0;

      // 2. Cria APENAS os meses faltantes (não toca nos existentes)
      for (const m of DEFAULT_MONTH_MODULES) {
        if (!existingMonthSet.has(m.month)) {
          await tx.studyMonth.create({
            data: {
              userId: session.userId,
              month: m.month,
              title: m.title,
              subtitle: m.subtitle,
              weeks: m.weeks,
              focus: m.focus,
              milestone: m.milestone,
              userEdited: false,
            },
          });
          addedMonthsCount++;
        }
      }

      // 3. Cria APENAS as aulas faltantes (não toca nem sobrescreve aulas existentes)
      for (const t of DEFAULT_TASKS_SEED) {
        if (!existingTaskTitles.has(t.title.trim().toLowerCase())) {
          await tx.studyTask.create({
            data: {
              userId: session.userId,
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
          addedTasksCount++;
        }
      }

      // 4. Retorna a lista completa atualizada (existentes + adicionados)
      const freshMonths = await tx.studyMonth.findMany({
        where: { userId: session.userId },
        orderBy: { month: "asc" },
      });

      const freshTasks = await tx.studyTask.findMany({
        where: { userId: session.userId },
        include: { subtasks: true },
        orderBy: [{ month: "asc" }, { order: "asc" }],
      });

      return {
        freshMonths,
        freshTasks,
        addedMonthsCount,
        addedTasksCount,
        keptTasksCount: existingTasks.length,
      };
    });

    return NextResponse.json({
      ok: true,
      message: `Restauração aditiva concluída: ${result.addedMonthsCount} módulos e ${result.addedTasksCount} aulas adicionadas. ${result.keptTasksCount} itens existentes preservados intactos.`,
      months: result.freshMonths,
      tasks: result.freshTasks,
      addedMonthsCount: result.addedMonthsCount,
      addedTasksCount: result.addedTasksCount,
      keptTasksCount: result.keptTasksCount,
    });
  } catch (err: unknown) {
    console.error("Erro ao restaurar trilha padrão de forma aditiva:", err);
    return NextResponse.json(
      { error: "Erro ao restaurar trilha padrão de forma aditiva" },
      { status: 500 }
    );
  }
}
