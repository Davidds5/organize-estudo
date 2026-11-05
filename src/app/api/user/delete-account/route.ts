import { NextResponse } from "next/server";
import { getSession, clearAuthCookie, comparePassword } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function DELETE(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  try {
    const body = await request.json().catch(() => ({}));
    const { password } = body;

    const user = await prisma.user.findUnique({
      where: { id: session.userId },
    });

    if (!user) {
      await clearAuthCookie();
      return NextResponse.json({ error: "Usuário não encontrado" }, { status: 404 });
    }

    if (password) {
      const match = await comparePassword(password, user.passwordHash);
      if (!match) {
        return NextResponse.json({ error: "Senha incorreta para confirmação de exclusão." }, { status: 403 });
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

