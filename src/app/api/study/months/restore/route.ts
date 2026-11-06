import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { MonthModule, StudyTask } from "@/types";

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const rate = await checkRateLimit(`month:restore:${session.userId}`, 30, 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Muitas requisições. Aguarde ${rate.retryAfterSeconds}s.` },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } }
    );
  }

  try {
    const body = await request.json();
    const { month, tasks } = body as { month?: MonthModule; tasks?: StudyTask[] };

    if (!month || typeof month.month !== "number") {
      return NextResponse.json({ error: "Dados do módulo inválidos" }, { status: 400 });
    }

    await prisma.$transaction(async (tx) => {
      // 1. Restaura o módulo
      await tx.studyMonth.upsert({
        where: {
          userId_month: {
            userId: session.userId,
            month: month.month,
          },
        },
        update: {
          title: month.title,
          subtitle: month.subtitle ?? null,
          weeks: month.weeks ?? null,
          focus: month.focus ?? null,
          milestone: month.milestone ?? null,
        },
        create: {
          userId: session.userId,
          month: month.month,
          title: month.title,
          subtitle: month.subtitle ?? null,
          weeks: month.weeks ?? null,
          focus: month.focus ?? null,
          milestone: month.milestone ?? null,
        },
      });

      // 2. Se houver tarefas associadas a serem restauradas
      if (Array.isArray(tasks) && tasks.length > 0) {
        for (const t of tasks) {
          // Cria a tarefa
          const createdTask = await tx.studyTask.create({
            data: {
              userId: session.userId,
              month: month.month,
              week: t.week || 1,
              category: t.category || "geral",
              title: t.title,
              description: t.description || null,
              status: t.status || "pending",
              order: t.order || 0,
              estimatedHours: t.estimatedHours || 2.0,
              spentHours: t.spentHours || 0.0,
              link: t.link || null,
              notes: t.notes || null,
              completedAt: t.completedAt ? new Date(t.completedAt) : null,
              isCustom: t.isCustom ?? true,
              subtasks:
                t.subtasks && t.subtasks.length > 0
                  ? {
                      create: t.subtasks.map((st) => ({
                        title: st.title,
                        completed: st.completed ?? false,
                      })),
                    }
                  : undefined,
            },
          });

          // Se registros antigos possuíam o ID anterior dessa tarefa, podemos revincular pelo título
          await tx.studyRecord.updateMany({
            where: {
              userId: session.userId,
              taskTitle: t.title,
              taskId: null,
            },
            data: {
              taskId: createdTask.id,
            },
          });
        }
      }
    });

    return NextResponse.json({ ok: true, message: "Módulo restaurado com sucesso." });
  } catch (err: unknown) {
    console.error("Erro ao restaurar módulo:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro ao restaurar módulo" },
      { status: 500 }
    );
  }
}

