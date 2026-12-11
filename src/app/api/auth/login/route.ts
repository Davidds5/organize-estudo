import { NextResponse } from "next/server";
import { DEMO_SESSION } from "@/lib/demo-session";
import { prisma } from "@/lib/prisma";
import { loginSchema } from "@/lib/validations";
import { comparePassword, signSessionToken, setAuthCookie } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";

// Hash bcrypt de custo 12 pré-computado para mitigação de timing attack (SEC-06)
const DUMMY_HASH = "$2b$12$e8x/kYd7Q9uP1089901ZMeW2K7o3JzY2ZfXQ6e2R4O4H5P9Q9Lz2m";

export async function POST(request: Request) {
  try {
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0] || "127.0.0.1";

    const body = await request.json().catch(() => ({}));
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "E-mail ou senha inválidos." },
        { status: 400 }
      );
    }

    const { email, password } = parsed.data;
    if (email === DEMO_SESSION.email) {
      return NextResponse.json({ error: "Este e-mail é reservado ao modo demonstração." }, { status: 400 });
    }

    // SEC-09: Rate limit independente por IP (bloqueia scanners e força bruta distribuída)
    const ipRate = await checkRateLimit(`login:ip:${ip}`, 20, 60 * 1000);
    if (!ipRate.allowed) {
      return NextResponse.json(
        { error: `Muitas tentativas a partir deste IP. Aguarde ${ipRate.retryAfterSeconds}s antes de tentar novamente.` },
        { status: 429, headers: { "Retry-After": String(ipRate.retryAfterSeconds) } }
      );
    }

    // Rate limit por IP + conta de e-mail (bloqueia força bruta em conta específica)
    const accountRate = await checkRateLimit(`login:account:${ip}:${email}`, 5, 60 * 1000);
    if (!accountRate.allowed) {
      return NextResponse.json(
        { error: `Muitas tentativas para esta conta. Aguarde ${accountRate.retryAfterSeconds}s antes de tentar novamente.` },
        { status: 429, headers: { "Retry-After": String(accountRate.retryAfterSeconds) } }
      );
    }

    const user = await prisma.user.findUnique({
      where: { email },
    });

    // SEC-06: Prevenção de Timing Attack para evitar enumeração de usuários
    // Se o usuário não existir, executa bcrypt.compare contra o DUMMY_HASH para igualar o tempo de resposta
    if (!user) {
      await comparePassword(password, DUMMY_HASH);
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

    if (user.status === "SUSPENDED") {
      return NextResponse.json(
        { error: "Esta conta foi suspensa pela administração." },
        { status: 403 }
      );
    }

    // Auto-promoção do primeiro admin caso coincida com ADMIN_EMAIL
    const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    let currentRole = user.role;
    if (adminEmail && user.email.toLowerCase() === adminEmail && user.role !== "ADMIN") {
      await prisma.user.update({
        where: { id: user.id },
        data: { role: "ADMIN" },
      });
      currentRole = "ADMIN";
    }

    const token = await signSessionToken({
      userId: user.id,
      email: user.email,
      displayName: user.displayName,
      role: currentRole,
      tokenVersion: user.tokenVersion,
    });

    await setAuthCookie(token);

    return NextResponse.json({
      ok: true,
      user: {
        id: user.id,
        name: user.name,
        displayName: user.displayName,
        email: user.email,
        role: currentRole,
        status: user.status,
        baseDays: user.baseDays,
        timezone: user.timezone,
        showInRanking: user.showInRanking,
        targetDays: user.targetDays,
        migratedAt: user.migratedAt,
      },
    });
  } catch (err: unknown) {
    console.error("Erro no login:", err);
    // Não vaza detalhes de exceção/driver de banco para o cliente
    return NextResponse.json(
      { error: "Erro interno no servidor ao processar o login." },
      { status: 500 }
    );
  }
}
