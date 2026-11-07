import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { getTaskTemplateKey } from "@/lib/merge-tasks";
import { batchTaskActionSchema } from "@/lib/validations";

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const rate = await checkRateLimit(`task:batch-action:${session.userId}`, 30, 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Muitas requisições. Aguarde ${rate.retryAfterSeconds}s.` },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } }
    );
  }

  try {
    const body = await request.json();
    const parsed = batchTaskActionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Dados inválidos" },
        { status: 400 }
      );
    }

    const { taskIds, action, targetMonth } = parsed.data;

    const result = await prisma.$transaction(async (tx) => {
      if (action === "delete") {
        // Busca as tarefas antes de deletar para capturar templateKeys excluídas
        const tasksToDelete = await tx.studyTask.findMany({
          where: {
            userId: session.userId,
            id: { in: taskIds },
          },
        });

        const deletedTemplateKeys = tasksToDelete
          .map((t) => getTaskTemplateKey(t))
          .filter((k): k is string => Boolean(k));

        if (deletedTemplateKeys.length > 0) {
          const pref = await tx.userPreference.findUnique({
            where: { userId: session.userId },
          });
          const settings = (pref?.settings as Record<string, any>) || {};
          const currentDeleted: string[] = Array.isArray(settings.deletedTemplateKeys)
            ? [...settings.deletedTemplateKeys]
            : [];

          let changed = false;
          for (const key of deletedTemplateKeys) {
            if (!currentDeleted.includes(key)) {
              currentDeleted.push(key);
              changed = true;
            }
          }

          if (changed) {
            await tx.userPreference.upsert({
              where: { userId: session.userId },
              create: {
                userId: session.userId,
                settings: { ...settings, deletedTemplateKeys: currentDeleted },
              },
              update: {
                settings: { ...settings, deletedTemplateKeys: currentDeleted },
              },
            });
          }
        }

        // Desvincula registros de histórico mantendo taskTitle intacto
        await tx.studyRecord.updateMany({
          where: {
            userId: session.userId,
            taskId: { in: taskIds },
          },
          data: {
            taskId: null,
          },
        });

        // Exclui tarefas e cascata subtasks
        const deleteRes = await tx.studyTask.deleteMany({
          where: {
            userId: session.userId,
            id: { in: taskIds },
          },
        });

        return { count: deleteRes.count };
      }

      if (action === "move") {
        if (!targetMonth) {
          throw new Error("Módulo de destino não especificado.");
        }

        const monthExists = await tx.studyMonth.findUnique({
          where: {
            userId_month: {
              userId: session.userId,
              month: targetMonth,
            },
          },
        });

        if (!monthExists) {
          throw new Error("Módulo de destino não encontrado.");
        }

        const updateRes = await tx.studyTask.updateMany({
          where: {
            userId: session.userId,
            id: { in: taskIds },
          },
          data: {
            month: targetMonth,
          },
        });

        return { count: updateRes.count };
      }

      if (action === "complete") {
        const updateRes = await tx.studyTask.updateMany({
          where: {
            userId: session.userId,
            id: { in: taskIds },
          },
          data: {
            status: "completed",
            completedAt: new Date(),
          },
        });

        return { count: updateRes.count };
      }

      if (action === "incomplete") {
        const updateRes = await tx.studyTask.updateMany({
          where: {
            userId: session.userId,
            id: { in: taskIds },
          },
          data: {
            status: "pending",
            completedAt: null,
          },
        });

        return { count: updateRes.count };
      }

      return { count: 0 };
    });

    return NextResponse.json({ ok: true, count: result.count });
  } catch (err: unknown) {
    console.error("Erro em batch-action de aulas:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro ao processar ação em lote" },
      { status: 500 }
    );
  }
}

