import { NextResponse } from "next/server";
import { getDemoMonths } from "@/lib/demo-fixtures";
import { getSession, getSessionStatus } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { studyMonthSchema, deleteMonthSchema } from "@/lib/validations";
import { checkRateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";
export const revalidate = 0;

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
    return NextResponse.json({ months: getDemoMonths(), isDemo: true }, { headers: { "Cache-Control": "no-store" } });
  }

  try {
    const months = await prisma.studyMonth.findMany({
      where: { userId: session.userId },
      orderBy: { month: "asc" },
    });

    return NextResponse.json(
      { months },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
          Pragma: "no-cache",
          Expires: "0",
        },
      }
    );
  } catch (err) {
    console.error("Erro no GET /api/study/months:", err);
    return NextResponse.json(
      { error: "Serviço temporariamente indisponível. Tente novamente em instantes." },
      { status: 503, headers: { "Retry-After": "10" } }
    );
  }
}

export async function PUT(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const rate = await checkRateLimit(`month:put:${session.userId}`, 60, 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Muitas requisições. Aguarde ${rate.retryAfterSeconds}s.` },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } }
    );
  }

  try {
    const body = await request.json();
    const parsed = studyMonthSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Dados inválidos" },
        { status: 400 }
      );
    }

    const { month, title, subtitle, weeks, focus, milestone } = parsed.data;

    const updatedMonth = await prisma.studyMonth.upsert({
      where: {
        userId_month: {
          userId: session.userId,
          month,
        },
      },
      update: {
        title,
        subtitle: subtitle ?? null,
        weeks: weeks ?? null,
        focus: focus ?? null,
        milestone: milestone ?? null,
        userEdited: true,
      },
      create: {
        userId: session.userId,
        month,
        title,
        subtitle: subtitle ?? null,
        weeks: weeks ?? null,
        focus: focus ?? null,
        milestone: milestone ?? null,
        userEdited: true,
      },
    });

    return NextResponse.json({ ok: true, month: updatedMonth });
  } catch (err) {
    console.error("Erro ao atualizar mês:", err);
    return NextResponse.json({ error: "Erro ao atualizar módulo do mês" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const rate = await checkRateLimit(`month:delete:${session.userId}`, 30, 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Muitas requisições. Aguarde ${rate.retryAfterSeconds}s.` },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } }
    );
  }

  try {
    const body = await request.json();
    const parsed = deleteMonthSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Dados inválidos" },
        { status: 400 }
      );
    }

    const { month, moveToMonth } = parsed.data;

    const existingMonth = await prisma.studyMonth.findUnique({
      where: {
        userId_month: {
          userId: session.userId,
          month,
        },
      },
    });

    if (!existingMonth) {
      return NextResponse.json({ error: "Módulo não encontrado" }, { status: 404 });
    }

    // Busca as tarefas atuais do módulo para histórico/desfazer
    const existingTasks = await prisma.studyTask.findMany({
      where: {
        userId: session.userId,
        month,
      },
      include: {
        subtasks: true,
      },
    });

    await prisma.$transaction(async (tx) => {
      if (moveToMonth) {
        // Valida que o módulo de destino existe para este usuário
        const targetMonth = await tx.studyMonth.findUnique({
          where: {
            userId_month: {
              userId: session.userId,
              month: moveToMonth,
            },
          },
        });
        if (!targetMonth) {
          throw new Error("Módulo de destino não encontrado.");
        }

        // Move as tarefas para o módulo de destino
        await tx.studyTask.updateMany({
          where: {
            userId: session.userId,
            month,
          },
          data: {
            month: moveToMonth,
          },
        });
      } else {
        // Exclui todas as tarefas e suas subtarefas
        const taskIds = existingTasks.map((t) => t.id);
        if (taskIds.length > 0) {
          // Desvincula taskId nos registros históricos de estudo mantendo taskTitle
          await tx.studyRecord.updateMany({
            where: {
              userId: session.userId,
              taskId: { in: taskIds },
            },
            data: {
              taskId: null,
            },
          });

          await tx.studyTask.deleteMany({
            where: {
              userId: session.userId,
              id: { in: taskIds },
            },
          });
        }
      }

      // Exclui o módulo
      await tx.studyMonth.delete({
        where: {
          userId_month: {
            userId: session.userId,
            month,
          },
        },
      });
    });

    return NextResponse.json({
      ok: true,
      deletedMonth: existingMonth,
      deletedTasks: moveToMonth ? [] : existingTasks,
      movedTasksCount: moveToMonth ? existingTasks.length : 0,
    });
  } catch (err: unknown) {
    console.error("Erro ao excluir módulo:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro ao excluir módulo" },
      { status: 500 }
    );
  }
}
