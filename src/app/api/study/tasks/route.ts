import { NextResponse } from "next/server";
import { getDemoTasks } from "@/lib/demo-fixtures";
import { getSession, getSessionStatus } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { studyTaskSchema } from "@/lib/validations";
import { checkRateLimit } from "@/lib/rate-limit";
import { INITIAL_TASKS_SEED } from "@/lib/storage";
import { getTaskTemplateKey } from "@/lib/merge-tasks";
import { isTaskContentEdited } from "@/lib/task-content";
import { z } from "zod";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const updateTaskSchema = studyTaskSchema.partial().extend({
  id: z.string().min(1),
});

export async function GET() {
  const authStatus = await getSessionStatus();
  if (authStatus.status === "db_unavailable") {
    return NextResponse.json(
      { error: "Serviço temporariamente indisponível. Tente novamente em instantes." },
      { status: 503, headers: { "Retry-After": "10" } }
    );
  }
  if (authStatus.status !== "authenticated") {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const session = authStatus.session;

  if (session.isDemo) {
    return NextResponse.json({ tasks: getDemoTasks(), isDemo: true }, { headers: { "Cache-Control": "no-store" } });
  }

  try {
    const tasks = await prisma.studyTask.findMany({
      where: { userId: session.userId },
      include: {
        subtasks: true,
      },
      orderBy: { order: "asc" },
    });

    return NextResponse.json(
      { tasks },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
          Pragma: "no-cache",
          Expires: "0",
        },
      }
    );
  } catch (err) {
    console.error("Erro no GET /api/study/tasks:", err);
    return NextResponse.json(
      { error: "Serviço temporariamente indisponível. Tente novamente em instantes." },
      { status: 503, headers: { "Retry-After": "10" } }
    );
  }
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const rate = await checkRateLimit(`task:post:${session.userId}`, 60, 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Muitas requisições. Aguarde ${rate.retryAfterSeconds}s.` },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } }
    );
  }

  try {
    const body = await request.json();
    const parsed = studyTaskSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Dados inválidos" },
        { status: 400 }
      );
    }

    const { subtasks, templateKey, ...taskData } = parsed.data;

    const lastTask = await prisma.studyTask.findFirst({
      where: { userId: session.userId, month: taskData.month },
      orderBy: { order: "desc" },
    });

    const nextOrder = taskData.order || (lastTask ? lastTask.order + 1 : 1);
    const deterministicId = templateKey ? `${templateKey}_${session.userId}` : undefined;

    const task = await prisma.studyTask.create({
      data: {
        ...(deterministicId ? { id: deterministicId } : {}),
        userId: session.userId,
        ...taskData,
        order: nextOrder,
        isCustom: taskData.isCustom ?? true,
        userEdited: taskData.userEdited ?? false,
        subtasks: subtasks && subtasks.length > 0
          ? {
              create: subtasks.map((st) => ({
                title: st.title,
                completed: st.completed,
              })),
            }
          : undefined,
      },
      include: { subtasks: true },
    });

    return NextResponse.json({ ok: true, task }, { status: 201 });
  } catch (err) {
    console.error("Erro ao criar aula:", err);
    return NextResponse.json({ error: "Erro ao criar aula" }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const rate = await checkRateLimit(`task:put:${session.userId}`, 60, 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Muitas requisições. Aguarde ${rate.retryAfterSeconds}s.` },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } }
    );
  }

  try {
    const body = await request.json();
    const parsed = updateTaskSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Dados inválidos" },
        { status: 400 }
      );
    }

    const { id, subtasks, ...taskUpdates } = parsed.data;

    let existing = await prisma.studyTask.findFirst({
      where: {
        userId: session.userId,
        OR: [
          { id },
          { id: `${id}_${session.userId}` },
        ],
      },
      include: { subtasks: true },
    });

    if (!existing) {
      // Upsert protetivo: se for uma tarefa padrão do currículo template (ex: 'task-js-57-64')
      const templateTask = INITIAL_TASKS_SEED.find((t) => t.id === id);
      if (templateTask) {
        const uniqueTaskId = `${templateTask.id}_${session.userId}`;
        const initialStatus = taskUpdates.status || templateTask.status || "pending";
        const isContentChanged = isTaskContentEdited(templateTask, { ...taskUpdates, subtasks });

        existing = await prisma.studyTask.create({
          data: {
            id: uniqueTaskId,
            userId: session.userId,
            month: templateTask.month,
            week: templateTask.week,
            category: templateTask.category,
            title: templateTask.title,
            description: templateTask.description,
            status: initialStatus,
            order: templateTask.order,
            estimatedHours: templateTask.estimatedHours,
            spentHours: templateTask.spentHours,
            userEdited: isContentChanged,
            isCustom: false,
            completedAt: initialStatus === "completed" ? new Date() : null,
            subtasks: templateTask.subtasks?.length
              ? {
                  create: templateTask.subtasks.map((st) => ({
                    title: st.title,
                    completed: st.completed || false,
                  })),
                }
              : undefined,
          },
          include: { subtasks: true },
        });
      } else {
        return NextResponse.json({ error: "Aula não encontrada" }, { status: 404 });
      }
    }

    const updatedTaskId = existing.id;
    const isContentChanged = isTaskContentEdited(existing, { ...taskUpdates, subtasks });
    const finalUserEdited = existing.userEdited || isContentChanged;

    const updatedTask = await prisma.$transaction(async (tx) => {
      // Se subtasks foram enviadas, sincronizar
      if (subtasks !== undefined) {
        // Remove subtasks que não estão mais na lista
        await tx.studySubtask.deleteMany({
          where: { taskId: updatedTaskId },
        });

        // Cria as subtasks atualizadas
        if (subtasks.length > 0) {
          await tx.studySubtask.createMany({
            data: subtasks.map((st) => ({
              taskId: updatedTaskId,
              title: st.title,
              completed: st.completed,
            })),
          });
        }
      }

      // Atualiza os campos da tarefa
      return await tx.studyTask.update({
        where: { id: updatedTaskId },
        data: {
          ...taskUpdates,
          userEdited: finalUserEdited,
          completedAt:
            taskUpdates.status === "completed" && existing!.status !== "completed"
              ? new Date()
              : taskUpdates.status && taskUpdates.status !== "completed"
              ? null
              : undefined,
        },
        include: { subtasks: true },
      });
    });

    return NextResponse.json({ ok: true, task: updatedTask });
  } catch (err) {
    console.error("Erro ao atualizar aula:", err);
    return NextResponse.json({ error: "Erro ao atualizar aula" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const rate = await checkRateLimit(`task:delete:${session.userId}`, 60, 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Muitas requisições. Aguarde ${rate.retryAfterSeconds}s.` },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } }
    );
  }

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "ID da aula não informado" }, { status: 400 });
    }

    const existing = await prisma.studyTask.findFirst({
      where: {
        userId: session.userId,
        OR: [
          { id },
          { id: `${id}_${session.userId}` },
        ],
      },
    });

    let templateKey: string | null = null;

    if (existing) {
      templateKey = getTaskTemplateKey(existing);
      await prisma.studyTask.delete({
        where: { id: existing.id },
      });
    } else {
      // Aula ainda não persistida no banco (ex: conta empty ou aula padrão não alterada)
      templateKey = getTaskTemplateKey({ id });
      if (!templateKey) {
        const tmpl = INITIAL_TASKS_SEED.find((t) => t.id === id || id.startsWith(`${t.id}_`));
        if (tmpl) templateKey = tmpl.id;
      }

      if (!templateKey) {
        return NextResponse.json({ error: "Aula não encontrada" }, { status: 404 });
      }
    }

    // Registra a chave do template excluído para nunca ressuscitar na mesclagem automática
    if (templateKey) {
      const pref = await prisma.userPreference.findUnique({
        where: { userId: session.userId },
      });
      const settings = (pref?.settings as Record<string, any>) || {};
      const deletedKeys: string[] = Array.isArray(settings.deletedTemplateKeys)
        ? [...settings.deletedTemplateKeys]
        : [];

      if (!deletedKeys.includes(templateKey)) {
        deletedKeys.push(templateKey);
        await prisma.userPreference.upsert({
          where: { userId: session.userId },
          create: {
            userId: session.userId,
            settings: { ...settings, deletedTemplateKeys: deletedKeys },
          },
          update: {
            settings: { ...settings, deletedTemplateKeys: deletedKeys },
          },
        });
      }
    }

    return NextResponse.json({
      ok: true,
      message: "Aula excluída com sucesso.",
      deletedTemplateKey: templateKey,
    });
  } catch (err) {
    console.error("Erro ao excluir aula:", err);
    return NextResponse.json({ error: "Erro ao excluir aula" }, { status: 500 });
  }
}

