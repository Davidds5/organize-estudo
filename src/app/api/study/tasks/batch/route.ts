import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { z } from "zod";

const batchTaskSchema = z
  .object({
    month: z.number().int().min(1).max(24),
    status: z.enum(["completed", "pending", "in_progress"]),
  })
  .strict();

export async function PATCH(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const rate = await checkRateLimit(`task:batch:${session.userId}`, 30, 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Muitas requisições. Aguarde ${rate.retryAfterSeconds}s.` },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } }
    );
  }

  try {
    const body = await request.json();
    const parsed = batchTaskSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Dados inválidos" },
        { status: 400 }
      );
    }

    const { month, status } = parsed.data;

    const result = await prisma.studyTask.updateMany({
      where: {
        userId: session.userId,
        month,
      },
      data: {
        status,
        completedAt: status === "completed" ? new Date() : null,
      },
    });

    return NextResponse.json({ ok: true, count: result.count });
  } catch (err) {
    console.error("Erro na atualização em lote de aulas por mês:", err);
    return NextResponse.json({ error: "Erro ao atualizar aulas do mês" }, { status: 500 });
  }
}

