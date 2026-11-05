import { NextResponse } from "next/server";
import { getSession, clearAuthCookie, comparePassword } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";

export async function DELETE(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  // Rate limit: máximo 5 tentativas de exclusão por 15 minutos por usuário
  const rate = await checkRateLimit(`delete-acc:${session.userId}`, 5, 15 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Muitas tentativas. Aguarde ${rate.retryAfterSeconds}s antes de tentar novamente.` },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } }
    );
  }

  try {
    const body = await request.json().catch(() => ({}));
    const { password } = body;

    // SEC-01 FIX: Senha é estritamente obrigatória para confirmar exclusão
    if (!password || typeof password !== "string" || password.trim().length === 0) {
      return NextResponse.json(
        { error: "A senha atual é estritamente obrigatória para confirmar a exclusão permanente da conta." },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { id: session.userId },
      select: { id: true, email: true, passwordHash: true, role: true },
    });

    if (!user) {
      await clearAuthCookie();
      return NextResponse.json({ error: "Usuário não encontrado" }, { status: 404 });
    }

    const match = await comparePassword(password, user.passwordHash);
    if (!match) {
      return NextResponse.json(
        { error: "Senha incorreta para confirmação de exclusão." },
        { status: 403 }
      );
    }

    // Regra de Segurança: Não permitir que o último admin exclua a si mesmo
    if (user.role === "ADMIN") {
      const totalAdmins = await prisma.user.count({ where: { role: "ADMIN" } });
      if (totalAdmins <= 1) {
        return NextResponse.json(
          { error: "Ação bloqueada: você é o único administrador ativo do sistema. Promova outro administrador antes de excluir sua conta." },
          { status: 400 }
        );
      }
    }

    // Cascata configurada no schema deleta studyRecords, tasks, subtasks e months automaticamente
    await prisma.user.delete({
      where: { id: session.userId },
    });

    await clearAuthCookie();

    return NextResponse.json({ ok: true, message: "Conta e todos os dados excluídos permanentemente." });
  } catch (err) {
    console.error("Erro ao excluir conta:", err);
    return NextResponse.json({ error: "Falha ao excluir a conta." }, { status: 500 });
  }
}

