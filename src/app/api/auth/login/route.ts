import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { loginSchema } from "@/lib/validations";
import { comparePassword, signSessionToken, setAuthCookie } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";

export async function POST(request: Request) {
  try {
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0] || "127.0.0.1";

    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "E-mail ou senha inválidos." },
        { status: 400 }
      );
    }

    const { email, password } = parsed.data;

    // Rate limit por IP e por e-mail
    const rate = checkRateLimit(`login:${ip}:${email}`, 8, 60 * 1000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: `Muitas tentativas de login. Aguarde ${rate.retryAfterSeconds}s antes de tentar novamente.` },
        { status: 429 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { email },
    });

    // Mensagem genérica para não vazar se o e-mail existe
    if (!user) {
      return NextResponse.json(
        { error: "E-mail ou senha incorretos." },
        { status: 401 }
      );
    }

    const validPassword = await comparePassword(password, user.passwordHash);
    if (!validPassword) {
      return NextResponse.json(
        { error: "E-mail ou senha incorretos." },
        { status: 401 }
      );
    }

    const token = await signSessionToken({
      userId: user.id,
      email: user.email,
      displayName: user.displayName,
    });

    await setAuthCookie(token);

    return NextResponse.json({
      ok: true,
      user: {
        id: user.id,
        name: user.name,
        displayName: user.displayName,
        email: user.email,
        timezone: user.timezone,
        showInRanking: user.showInRanking,
        targetDays: user.targetDays,
        migratedAt: user.migratedAt,
      },
    });
  } catch (err: unknown) {
    console.error("Erro no login:", err);
    const message = err instanceof Error ? err.message : "Erro desconhecido";
    return NextResponse.json(
      { error: `Erro no login: ${message}` },
      { status: 500 }
    );
  }
}

