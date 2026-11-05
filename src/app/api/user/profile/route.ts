import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { profileUpdateSchema } from "@/lib/validations";
import { checkRateLimit } from "@/lib/rate-limit";

export async function PATCH(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  // SEC-09: Rate limit de atualização de perfil (máx 30/min por usuário)
  const rate = await checkRateLimit(`profile:${session.userId}`, 30, 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Muitas atualizações seguidas. Aguarde ${rate.retryAfterSeconds}s.` },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } }
    );
  }

  try {
    const body = await request.json();
    const parsed = profileUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Dados inválidos" },
        { status: 400 }
      );
    }

    const updated = await prisma.user.update({
      where: { id: session.userId },
      data: parsed.data,
      select: {
        id: true,
        name: true,
        displayName: true,
        email: true,
        role: true,
        status: true,
        baseDays: true,
        timezone: true,
        showInRanking: true,
        targetDays: true,
        migratedAt: true,
      },
    });

    return NextResponse.json({ ok: true, user: updated });
  } catch (err) {
    console.error("Erro ao atualizar perfil:", err);
    return NextResponse.json({ error: "Erro ao atualizar dados do perfil" }, { status: 500 });
  }
}

