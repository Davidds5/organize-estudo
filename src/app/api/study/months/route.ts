import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { studyMonthSchema } from "@/lib/validations";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const months = await prisma.studyMonth.findMany({
    where: { userId: session.userId },
    orderBy: { month: "asc" },
  });

  return NextResponse.json({ months });
}

export async function PUT(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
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
      },
      create: {
        userId: session.userId,
        month,
        title,
        subtitle: subtitle ?? null,
        weeks: weeks ?? null,
        focus: focus ?? null,
        milestone: milestone ?? null,
      },
    });

    return NextResponse.json({ ok: true, month: updatedMonth });
  } catch (err) {
    console.error("Erro ao atualizar mês:", err);
    return NextResponse.json({ error: "Erro ao atualizar módulo do mês" }, { status: 500 });
  }
}

