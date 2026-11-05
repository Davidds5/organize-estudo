import { NextResponse } from "next/server";
import { getSession, clearAuthCookie } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST() {
  const session = await getSession();
  if (session && session.userId) {
    try {
      // Invalidação server-side do token: incrementa tokenVersion
      await prisma.user.update({
        where: { id: session.userId },
        data: { tokenVersion: { increment: 1 } },
      });
    } catch (err) {
      console.error("Erro ao invalidar versão do token no logout:", err);
    }
  }

  await clearAuthCookie();
  return NextResponse.json({ ok: true, message: "Desconectado com sucesso." });
}
