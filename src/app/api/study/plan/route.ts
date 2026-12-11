import { NextResponse } from "next/server";
import { getDemoPlanItems } from "@/lib/demo-fixtures";
import { getSessionStatus } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { planItemSchema, planItemUpdateSchema } from "@/lib/validations";
import { checkRateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";
export const revalidate = 0;

/**
 * GET /api/study/plan
 * Parâmetros opcionais:
 * - date: "YYYY-MM-DD" -> retorna itens de um dia específico
 * - month: "YYYY-MM" -> retorna todos os itens do mês para visualização do calendário
 * Sem parâmetros: retorna todos os itens do usuário
 */
export async function GET(request: Request) {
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
  const { searchParams } = new URL(request.url);
  const dateParam = searchParams.get("date");
  const monthParam = searchParams.get("month");

  if (session.isDemo) {
    const date = dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam) ? dateParam : null;
    const month = monthParam && /^\d{4}-\d{2}$/.test(monthParam) ? monthParam : null;
    const planItems = getDemoPlanItems().filter((item) =>
      date ? item.date === date : !month || item.date.startsWith(month)
    );
    return NextResponse.json({ planItems, isDemo: true }, { headers: { "Cache-Control": "no-store" } });
  }

  try {
    const whereClause: any = { userId: session.userId };

    if (dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam)) {
      whereClause.date = dateParam;
    } else if (monthParam && /^\d{4}-\d{2}$/.test(monthParam)) {
      whereClause.date = { startsWith: monthParam };
    }

    const planItems = await prisma.planItem.findMany({
      where: whereClause,
      include: {
        task: {
          select: {
            id: true,
            title: true,
            category: true,
            status: true,
          },
        },
      },
      orderBy: [
        { date: "asc" },
        { order: "asc" },
        { createdAt: "asc" },
      ],
    });

    return NextResponse.json(
      {
        planItems: planItems.map((item) => ({
          id: item.id,
          userId: item.userId,
          date: item.date,
          taskId: item.taskId,
          taskTitle: item.task?.title || null,
          title: item.title,
          priority: item.priority as any,
          plannedMinutes: item.plannedMinutes,
          doneMinutes: item.doneMinutes,
          status: item.status as any,
          order: item.order,
          createdAt: item.createdAt.toISOString(),
          updatedAt: item.updatedAt.toISOString(),
        })),
      },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
          Pragma: "no-cache",
          Expires: "0",
        },
      }
    );
  } catch (err) {
    console.error("Erro no GET /api/study/plan:", err);
    return NextResponse.json(
      { error: "Erro interno ao buscar plano de estudos" },
      { status: 500 }
    );
  }
}

/**
 * POST /api/study/plan
 * Cria um novo item na Agenda para o usuário autenticado
 */
export async function POST(request: Request) {
  const authStatus = await getSessionStatus();
  if (authStatus.status === "db_unavailable") {
    return NextResponse.json(
      { error: "Serviço temporariamente indisponível." },
      { status: 503, headers: { "Retry-After": "10" } }
    );
  }
  if (authStatus.status !== "authenticated") {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const session = authStatus.session;
  const rate = await checkRateLimit(`plan:post:${session.userId}`, 60, 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Muitas requisições. Aguarde ${rate.retryAfterSeconds}s antes de criar novo item.` },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } }
    );
  }

  try {
    const body = await request.json();
    const parsed = planItemSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Dados inválidos", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { date, taskId, title, priority, plannedMinutes, doneMinutes, status, order } = parsed.data;

    // Se taskId fornecido, verificar que pertence ao usuário (Prevenção de IDOR)
    if (taskId) {
      const taskBelongs = await prisma.studyTask.findFirst({
        where: { id: taskId, userId: session.userId },
        select: { id: true, title: true },
      });
      if (!taskBelongs) {
        return NextResponse.json(
          { error: "A tarefa informada não pertence ao seu perfil." },
          { status: 403 }
        );
      }
    }

    const created = await prisma.planItem.create({
      data: {
        userId: session.userId,
        date,
        taskId: taskId || null,
        title,
        priority: priority || "media",
        plannedMinutes: plannedMinutes || 30,
        doneMinutes: doneMinutes || 0,
        status: status || "pendente",
        order: typeof order === "number" ? order : 0,
      },
      include: {
        task: {
          select: { id: true, title: true },
        },
      },
    });

    return NextResponse.json(
      {
        planItem: {
          id: created.id,
          userId: created.userId,
          date: created.date,
          taskId: created.taskId,
          taskTitle: created.task?.title || null,
          title: created.title,
          priority: created.priority,
          plannedMinutes: created.plannedMinutes,
          doneMinutes: created.doneMinutes,
          status: created.status,
          order: created.order,
          createdAt: created.createdAt.toISOString(),
          updatedAt: created.updatedAt.toISOString(),
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Erro no POST /api/study/plan:", err);
    return NextResponse.json(
      { error: "Erro interno ao criar item no plano" },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/study/plan
 * Atualiza campos de um PlanItem (status, doneMinutes, date, order, etc.)
 */
export async function PATCH(request: Request) {
  const authStatus = await getSessionStatus();
  if (authStatus.status === "db_unavailable") {
    return NextResponse.json(
      { error: "Serviço temporariamente indisponível." },
      { status: 503, headers: { "Retry-After": "10" } }
    );
  }
  if (authStatus.status !== "authenticated") {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const session = authStatus.session;
  try {
    const body = await request.json();
    const parsed = planItemUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Dados inválidos", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { id, ...updates } = parsed.data;

    // Verificar se pertence ao usuário (Prevenção de IDOR)
    const existing = await prisma.planItem.findFirst({
      where: { id, userId: session.userId },
    });
    if (!existing) {
      return NextResponse.json(
        { error: "Item do plano não encontrado ou não pertence ao seu perfil." },
        { status: 404 }
      );
    }

    // Se taskId foi atualizado, verificar permissão
    if (updates.taskId) {
      const taskBelongs = await prisma.studyTask.findFirst({
        where: { id: updates.taskId, userId: session.userId },
      });
      if (!taskBelongs) {
        return NextResponse.json(
          { error: "A tarefa informada não pertence ao seu perfil." },
          { status: 403 }
        );
      }
    }

    const updated = await prisma.planItem.update({
      where: { id },
      data: updates,
      include: {
        task: {
          select: { id: true, title: true },
        },
      },
    });

    return NextResponse.json({
      planItem: {
        id: updated.id,
        userId: updated.userId,
        date: updated.date,
        taskId: updated.taskId,
        taskTitle: updated.task?.title || null,
        title: updated.title,
        priority: updated.priority,
        plannedMinutes: updated.plannedMinutes,
        doneMinutes: updated.doneMinutes,
        status: updated.status,
        order: updated.order,
        createdAt: updated.createdAt.toISOString(),
        updatedAt: updated.updatedAt.toISOString(),
      },
    });
  } catch (err) {
    console.error("Erro no PATCH /api/study/plan:", err);
    return NextResponse.json(
      { error: "Erro interno ao atualizar item do plano" },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/study/plan?id=xxx
 * Exclui um item da agenda (somente do usuário autenticado)
 * Retorna o item excluído para suporte a Desfazer (Undo)
 */
export async function DELETE(request: Request) {
  const authStatus = await getSessionStatus();
  if (authStatus.status === "db_unavailable") {
    return NextResponse.json(
      { error: "Serviço temporariamente indisponível." },
      { status: 503, headers: { "Retry-After": "10" } }
    );
  }
  if (authStatus.status !== "authenticated") {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const session = authStatus.session;
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");

  if (!id) {
    return NextResponse.json({ error: "ID do item é obrigatório" }, { status: 400 });
  }

  try {
    const existing = await prisma.planItem.findFirst({
      where: { id, userId: session.userId },
      include: {
        task: { select: { id: true, title: true } },
      },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Item do plano não encontrado ou não pertence ao seu perfil." },
        { status: 404 }
      );
    }

    await prisma.planItem.delete({
      where: { id },
    });

    return NextResponse.json({
      success: true,
      deletedItem: {
        id: existing.id,
        userId: existing.userId,
        date: existing.date,
        taskId: existing.taskId,
        taskTitle: existing.task?.title || null,
        title: existing.title,
        priority: existing.priority,
        plannedMinutes: existing.plannedMinutes,
        doneMinutes: existing.doneMinutes,
        status: existing.status,
        order: existing.order,
      },
    });
  } catch (err) {
    console.error("Erro no DELETE /api/study/plan:", err);
    return NextResponse.json(
      { error: "Erro interno ao excluir item do plano" },
      { status: 500 }
    );
  }
}
