import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { reorderSchema } from "@/lib/validations";
import { checkRateLimit } from "@/lib/rate-limit";

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  // Rate limit: máx 30 reordenações por minuto por usuário
  const rate = await checkRateLimit(`reorder:${session.userId}`, 30, 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Muitas requisições. Aguarde ${rate.retryAfterSeconds}s.` },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } }
    );
  }

  try {
    const body = await request.json();
    const parsed = reorderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Dados de reordenação inválidos" },
        { status: 400 }
      );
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
