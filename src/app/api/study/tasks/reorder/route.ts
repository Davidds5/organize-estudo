import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const reorderSchema = z.object({
  items: z.array(
    z.object({
      id: z.string(),
      order: z.number().int(),
    })
  ),
});

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = reorderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Dados de reordenação inválidos" }, { status: 400 });
    }

    await prisma.$transaction(
      parsed.data.items.map((item) =>
        prisma.studyTask.updateMany({
          where: { id: item.id, userId: session.userId },
          data: { order: item.order },
        })
      )
    );

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Erro na reordenação:", err);
    return NextResponse.json({ error: "Erro ao reordenar aulas" }, { status: 500 });
  }
}

