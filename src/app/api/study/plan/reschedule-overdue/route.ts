import { NextResponse } from "next/server";
import { getSessionStatus } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

export const dynamic = "force-dynamic";

const rescheduleSchema = z.object({
  targetDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data deve estar no formato YYYY-MM-DD"),
});

export async function POST(request: Request) {
  const authStatus = await getSessionStatus();
  if (authStatus.status !== "authenticated") {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const session = authStatus.session;

  try {
    const body = await request.json();
    const parsed = rescheduleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Data de destino inválida", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { targetDate } = parsed.data;

    // Busca itens pendentes de datas passadas
    const overdueItems = await prisma.planItem.findMany({
      where: {
        userId: session.userId,
        date: { lt: targetDate },
        status: { in: ["pendente", "em_andamento"] },
      },
    });

    if (overdueItems.length === 0) {
      return NextResponse.json({ count: 0, message: "Nenhum item atrasado encontrado." });
    }

    // Atualiza a data para a targetDate
    const updateResult = await prisma.planItem.updateMany({
      where: {
        userId: session.userId,
        date: { lt: targetDate },
        status: { in: ["pendente", "em_andamento"] },
      },
      data: {
        date: targetDate,
      },
    });

    return NextResponse.json({
      success: true,
      count: updateResult.count,
      message: `${updateResult.count} itens atrasados reagendados com sucesso para ${targetDate}.`,
    });
  } catch (err) {
    console.error("Erro no POST /api/study/plan/reschedule-overdue:", err);
    return NextResponse.json(
      { error: "Erro interno ao reagendar itens atrasados" },
      { status: 500 }
    );
  }
}
