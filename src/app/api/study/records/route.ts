import { NextResponse } from "next/server";
import { getDemoRecords } from "@/lib/demo-fixtures";
import { getSession, getSessionStatus } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { studyRecordSchema } from "@/lib/validations";
import { checkRateLimit } from "@/lib/rate-limit";
import { z } from "zod";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const updateRecordSchema = studyRecordSchema.partial().extend({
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
    return NextResponse.json({ records: getDemoRecords(), isDemo: true }, { headers: { "Cache-Control": "no-store" } });
  }

  try {
    const records = await prisma.studyRecord.findMany({
      where: { userId: session.userId },
      orderBy: { date: "desc" },
    });

    return NextResponse.json(
      { records },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
          Pragma: "no-cache",
          Expires: "0",
        },
      }
    );
  } catch (err) {
    console.error("Erro no GET /api/study/records:", err);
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

  const rate = await checkRateLimit(`record:post:${session.userId}`, 60, 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Muitas requisições. Aguarde ${rate.retryAfterSeconds}s antes de registrar novamente.` },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } }
    );
  }

  try {
    const body = await request.json();
    const parsed = studyRecordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Dados inválidos" },
        { status: 400 }
      );
    }

    const data = parsed.data;

    // Limite de 16h por dia no mesmo dia
    const existingDayRecords = await prisma.studyRecord.findMany({
      where: {
        userId: session.userId,
        date: data.date,
      },
      select: { hours: true },
    });

    const dayTotal = existingDayRecords.reduce((acc, r) => acc + r.hours, 0);
    if (dayTotal + data.hours > 16) {
      return NextResponse.json(
        {
          error: `Limite diário excedido. Você já registrou ${dayTotal}h hoje. O limite máximo é 16h por dia.`,
        },
        { status: 400 }
      );
    }

    const newRecord = await prisma.$transaction(async (tx) => {
      const record = await tx.studyRecord.create({
        data: {
          userId: session.userId,
          date: data.date,
          hours: data.hours,
          topics: data.topics,
          dayType: data.dayType,
          rating: data.rating ?? null,
          notes: data.notes ?? null,
          taskId: data.taskId ?? null,
          taskTitle: data.taskTitle ?? null,
          source: data.source || "manual",
        },
      });

      // Se vinculado a uma aula, atualizar spentHours e marcar em andamento se pendente
      if (data.taskId) {
        const task = await tx.studyTask.findFirst({
          where: { id: data.taskId, userId: session.userId },
        });
        if (task) {
          await tx.studyTask.update({
            where: { id: task.id },
            data: {
              spentHours: Number((task.spentHours + data.hours).toFixed(2)),
              status: task.status === "pending" ? "in_progress" : task.status,
            },
          });
        }
      }

      return record;
    });

    return NextResponse.json({ ok: true, record: newRecord }, { status: 201 });
  } catch (err) {
    console.error("Erro ao criar registro:", err);
    return NextResponse.json({ error: "Erro interno ao registrar estudo" }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const rate = await checkRateLimit(`record:put:${session.userId}`, 60, 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Muitas requisições. Aguarde ${rate.retryAfterSeconds}s.` },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } }
    );
  }

  try {
    const body = await request.json();
    const parsed = updateRecordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Dados inválidos" },
        { status: 400 }
      );
    }

    const { id, ...updates } = parsed.data;

    // Verificar se pertence ao usuário
    const existing = await prisma.studyRecord.findFirst({
      where: { id, userId: session.userId },
    });

    if (!existing) {
      return NextResponse.json({ error: "Registro não encontrado" }, { status: 404 });
    }

    // Se estiver atualizando horas ou data, verificar limite de 16h do dia
    const targetDate = updates.date || existing.date;
    const targetHours = updates.hours !== undefined ? updates.hours : existing.hours;

    const otherDayRecords = await prisma.studyRecord.findMany({
      where: {
        userId: session.userId,
        date: targetDate,
        id: { not: id },
      },
      select: { hours: true },
    });

    const dayTotalOther = otherDayRecords.reduce((acc, r) => acc + r.hours, 0);
    if (dayTotalOther + targetHours > 16) {
      return NextResponse.json(
        {
          error: `Limite diário excedido. Outros registros somam ${dayTotalOther}h neste dia. Máximo permitido: 16h.`,
        },
        { status: 400 }
      );
    }

    const updated = await prisma.studyRecord.update({
      where: { id },
      data: updates,
    });

    return NextResponse.json({ ok: true, record: updated });
  } catch (err) {
    console.error("Erro ao atualizar registro:", err);
    return NextResponse.json({ error: "Erro ao atualizar registro" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const rate = await checkRateLimit(`record:delete:${session.userId}`, 60, 60 * 1000);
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
      return NextResponse.json({ error: "ID do registro não informado" }, { status: 400 });
    }

    const existing = await prisma.studyRecord.findFirst({
      where: { id, userId: session.userId },
    });

    if (!existing) {
      return NextResponse.json({ error: "Registro não encontrado" }, { status: 404 });
    }

    await prisma.studyRecord.delete({
      where: { id },
    });

    return NextResponse.json({ ok: true, message: "Registro excluído com sucesso." });
  } catch (err) {
    console.error("Erro ao excluir registro:", err);
    return NextResponse.json({ error: "Erro ao excluir registro" }, { status: 500 });
  }
}

