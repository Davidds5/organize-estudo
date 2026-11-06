import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { DEFAULT_MONTH_MODULES, DEFAULT_TASKS_SEED } from "@/lib/default-curriculum";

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
      // 1. Desvincula referências de taskId em registros históricos sem apagar o histórico de horas
      await tx.studyRecord.updateMany({
        where: { userId: session.userId },
        data: { taskId: null },
      });

      // 2. Remove tarefas e meses existentes do usuário
      await tx.studyTask.deleteMany({
        where: { userId: session.userId },
      });
      await tx.studyMonth.deleteMany({
        where: { userId: session.userId },
      });

      // 3. Recria os 6 meses padrão
      for (const m of DEFAULT_MONTH_MODULES) {
        await tx.studyMonth.create({
          data: {
            userId: session.userId,
            month: m.month,
            title: m.title,
            subtitle: m.subtitle,
            weeks: m.weeks,
            focus: m.focus,
            milestone: m.milestone,
          },
        });
      }

      // 4. Recria as 30 aulas padrão estruturadas
      for (const t of DEFAULT_TASKS_SEED) {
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
      }

      const freshMonths = await tx.studyMonth.findMany({
        where: { userId: session.userId },
        orderBy: { month: "asc" },
      });

      const freshTasks = await tx.studyTask.findMany({
        where: { userId: session.userId },
        include: { subtasks: true },
        orderBy: { order: "asc" },
      });

      return { freshMonths, freshTasks };
    });

    return NextResponse.json({
      ok: true,
      months: result.freshMonths,
      tasks: result.freshTasks,
    });
  } catch (err: unknown) {
    console.error("Erro ao restaurar trilha padrão:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro ao restaurar trilha padrão" },
      { status: 500 }
    );
  }
}

