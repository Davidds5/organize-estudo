import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { resetPasswordSchema } from "@/lib/validations";
import { checkRateLimit } from "@/lib/rate-limit";
import { hashPassword } from "@/lib/auth";
import crypto from "crypto";

export async function POST(request: Request) {
  try {
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0] || "127.0.0.1";

    const body = await request.json().catch(() => ({}));
    const parsed = resetPasswordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Dados inválidos para redefinição de senha." },
        { status: 400 }
      );
    }

    const { token, newPassword } = parsed.data;

    // Rate limit por IP (10/min)
    const rate = await checkRateLimit(`reset-pass:${ip}`, 10, 60 * 1000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: `Muitas tentativas. Aguarde ${rate.retryAfterSeconds}s antes de tentar novamente.` },
        { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } }
      );
    }

    // Calcula SHA-256 do token recebido
    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");

    const resetRecord = await prisma.passwordResetToken.findUnique({
      where: { tokenHash },
    });

    const now = new Date();
    if (!resetRecord || resetRecord.usedAt !== null || resetRecord.expiresAt < now) {
      return NextResponse.json(
        { error: "Token de recuperação inválido, expirado ou já utilizado." },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { email: resetRecord.email },
    });

    if (!user) {
      return NextResponse.json(
        { error: "Usuário não encontrado." },
        { status: 404 }
      );
    }

    const newPasswordHash = await hashPassword(newPassword);

    // Atualiza a senha, invalida todas as sessões anteriores incrementando tokenVersion e marca token como usado
    await prisma.$transaction([
      prisma.user.update({
        where: { id: user.id },
        data: {
          passwordHash: newPasswordHash,
          tokenVersion: { increment: 1 }, // Revoga todos os JWTs emitidos antes desta troca
        },
      }),
      prisma.passwordResetToken.update({
        where: { id: resetRecord.id },
        data: { usedAt: new Date() },
      }),
    ]);

    return NextResponse.json({
      ok: true,
      message: "Senha alterada com sucesso! Todas as sessões anteriores foram desconectadas. Faça login com sua nova senha.",
    });
  } catch (err) {
    console.error("Erro na redefinição de senha:", err);
    return NextResponse.json(
      { error: "Erro interno no servidor ao redefinir senha." },
      { status: 500 }
    );
  }
}

