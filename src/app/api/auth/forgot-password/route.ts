import { NextResponse } from "next/server";
import { DEMO_SESSION } from "@/lib/demo-session";
import { prisma } from "@/lib/prisma";
import { forgotPasswordSchema } from "@/lib/validations";
import { checkRateLimit } from "@/lib/rate-limit";
import { comparePassword } from "@/lib/auth";
import crypto from "crypto";

const DUMMY_HASH = "$2b$12$e8x/kYd7Q9uP1089901ZMeW2K7o3JzY2ZfXQ6e2R4O4H5P9Q9Lz2m";

export async function POST(request: Request) {
  try {
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0] || "127.0.0.1";

    const body = await request.json().catch(() => ({}));
    const parsed = forgotPasswordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Informe um e-mail válido." },
        { status: 400 }
      );
    }

    const { email } = parsed.data;
    if (email === DEMO_SESSION.email) {
      return NextResponse.json({ error: "Este e-mail é reservado ao modo demonstração." }, { status: 400 });
    }

    // Rate limit por IP (5/min) e por e-mail (3 por 15 min)
    const ipRate = await checkRateLimit(`forgot:ip:${ip}`, 5, 60 * 1000);
    if (!ipRate.allowed) {
      return NextResponse.json(
        { error: `Muitas tentativas. Aguarde ${ipRate.retryAfterSeconds}s antes de tentar novamente.` },
        { status: 429, headers: { "Retry-After": String(ipRate.retryAfterSeconds) } }
      );
    }

    const emailRate = await checkRateLimit(`forgot:email:${email}`, 3, 15 * 60 * 1000);
    if (!emailRate.allowed) {
      return NextResponse.json(
        { error: `Muitas solicitações para este e-mail. Aguarde ${emailRate.retryAfterSeconds}s.` },
        { status: 429, headers: { "Retry-After": String(emailRate.retryAfterSeconds) } }
      );
    }

    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      // Timing attack mitigation: executa comparação contra dummy hash para igualar tempo
      await comparePassword("timing_mitigation_pad", DUMMY_HASH);
      return NextResponse.json({
        ok: true,
        message: "Se este e-mail estiver cadastrado, as instruções para redefinição foram enviadas.",
      });
    }

    // Gera token criptográfico seguro de 32 bytes (64 caracteres hexadecimais)
    const rawToken = crypto.randomBytes(32).toString("hex");
    const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hora de expiração

    await prisma.passwordResetToken.create({
      data: {
        email: user.email,
        tokenHash,
        expiresAt,
      },
    });

    // Em produção real, o token seria enviado por e-mail transacional (ex: Resend).
    // Para ambientes de teste automatizado e desenvolvimento, expõe debugToken se autorizado.
    const isTestOrDev = process.env.NODE_ENV !== "production" || process.env.ENABLE_DEBUG_AUTH === "true";

    return NextResponse.json({
      ok: true,
      message: "Se este e-mail estiver cadastrado, as instruções para redefinição foram enviadas.",
      debugToken: isTestOrDev ? rawToken : undefined,
    });
  } catch (err) {
    console.error("Erro na recuperação de senha:", err);
    return NextResponse.json(
      { error: "Erro interno no servidor ao processar solicitação." },
      { status: 500 }
    );
  }
}
