import { NextResponse } from "next/server";
import { getAuthToken, verifySessionToken, clearAuthCookie } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST() {
  const token = await getAuthToken();
  if (token) {
    const payload = await verifySessionToken(token);
    if (payload?.userId && !payload.isDemo) {
      try {
        // Invalidação server-side do token: incrementa tokenVersion
        await prisma.user.update({
          where: { id: payload.userId },
          data: { tokenVersion: { increment: 1 } },
        });
      } catch (err) {
        console.error("Erro ao invalidar versão do token no logout:", err);
      }
    }
  }

  await clearAuthCookie();
  return NextResponse.json({ ok: true, message: "Desconectado com sucesso." });
}
