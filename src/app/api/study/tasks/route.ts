import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { studyTaskSchema } from "@/lib/validations";
import { checkRateLimit } from "@/lib/rate-limit";
import { z } from "zod";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const updateTaskSchema = studyTaskSchema.partial().extend({
  id: z.string().min(1),
});

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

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

    const { subtasks, ...taskData } = parsed.data;

    const lastTask = await prisma.studyTask.findFirst({
      where: { userId: session.userId, month: taskData.month },
      orderBy: { order: "desc" },
    });

    const nextOrder = taskData.order || (lastTask ? lastTask.order + 1 : 1);

    const task = await prisma.studyTask.create({
      data: {
        userId: session.userId,
        ...taskData,
        order: nextOrder,
        isCustom: true,
        userEdited: true,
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

    const existing = await prisma.studyTask.findFirst({
      where: { id, userId: session.userId },
      include: { subtasks: true },
    });

    if (!existing) {
      return NextResponse.json({ error: "Aula não encontrada" }, { status: 404 });
    }

    const updatedTask = await prisma.$transaction(async (tx) => {
      // Se subtasks foram enviadas, sincronizar
      if (subtasks !== undefined) {
        // Remove subtasks que não estão mais na lista
        await tx.studySubtask.deleteMany({
          where: { taskId: id },
        });

        // Cria as subtasks atualizadas
        if (subtasks.length > 0) {
          await tx.studySubtask.createMany({
            data: subtasks.map((st) => ({
              taskId: id,
              title: st.title,
              completed: st.completed,
            })),
          });
        }
      }

      // Atualiza os campos da tarefa
      return await tx.studyTask.update({
        where: { id },
        data: {
          ...taskUpdates,
          userEdited: true,
          completedAt:
            taskUpdates.status === "completed" && existing.status !== "completed"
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
      where: { id, userId: session.userId },
    });

    if (!existing) {
      return NextResponse.json({ error: "Aula não encontrada" }, { status: 404 });
    }

    await prisma.studyTask.delete({
      where: { id },
    });

    return NextResponse.json({ ok: true, message: "Aula excluída com sucesso." });
  } catch (err) {
    console.error("Erro ao excluir aula:", err);
    return NextResponse.json({ error: "Erro ao excluir aula" }, { status: 500 });
  }
}

