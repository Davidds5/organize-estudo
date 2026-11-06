import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { signupSchema } from "@/lib/validations";
import { hashPassword, signSessionToken, setAuthCookie } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { DEFAULT_MONTH_MODULES, DEFAULT_TASKS_SEED } from "@/lib/default-curriculum";

export async function POST(request: Request) {
  try {
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0] || "127.0.0.1";
    const rate = await checkRateLimit(`cadastro:${ip}`, 5, 60 * 1000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: `Muitas tentativas. Aguarde ${rate.retryAfterSeconds}s antes de tentar novamente.` },
        { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } }
      );
    }

    const body = await request.json();
    const parsed = signupSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Dados inválidos" },
        { status: 400 }
      );
    }

    const { name, displayName, email, password, startTemplate, timezone } = parsed.data;

    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      return NextResponse.json(
        { error: "Este e-mail já está em uso." },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(password);
    const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const isAdmin = Boolean(adminEmail && email.toLowerCase() === adminEmail);

    // Cria o usuário e faz o seed padrão se solicitado
    const user = await prisma.$transaction(async (tx) => {
      const newUser = await tx.user.create({
        data: {
          name,
          displayName,
          email,
          passwordHash,
          timezone,
          role: isAdmin ? "ADMIN" : "USER",
          status: "ACTIVE",
          baseDays: isAdmin ? 26 : 0,
          showInRanking: false,
          targetDays: 180,
          acceptedTermsAt: new Date(),
          termsVersion: "2026-11-06",
        },
      });

      if (startTemplate === "standard") {
        // Garantia de segurança: seed e template só executam quando a conta não tem módulos nem aulas
        const existingMonthCount = await tx.studyMonth.count({
          where: { userId: newUser.id },
        });
        const existingTaskCount = await tx.studyTask.count({
          where: { userId: newUser.id },
        });

        if (existingMonthCount === 0 && existingTaskCount === 0) {
          // Criar os 6 meses padrão
          for (const m of DEFAULT_MONTH_MODULES) {
            await tx.studyMonth.create({
              data: {
                userId: newUser.id,
                month: m.month,
                title: m.title,
                subtitle: m.subtitle,
                weeks: m.weeks,
                focus: m.focus,
                milestone: m.milestone,
                userEdited: false,
              },
            });
          }

          // Criar as aulas e subtarefas padrão
          for (const t of DEFAULT_TASKS_SEED) {
            await tx.studyTask.create({
              data: {
                userId: newUser.id,
                month: t.month,
                week: t.week,
                category: t.category,
                title: t.title,
                description: t.description,
                status: t.status,
                order: t.order,
                estimatedHours: t.estimatedHours,
                spentHours: t.spentHours,
                userEdited: false,
                subtasks: t.subtasks?.length
                  ? {
                      create: t.subtasks.map((st) => ({
                        title: st.title,
                        completed: st.completed,
                      })),
                    }
                  : undefined,
              },
            });
          }
        }
      }

      return newUser;
    });

    const token = await signSessionToken({
      userId: user.id,
      email: user.email,
      displayName: user.displayName,
      role: user.role,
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
        role: user.role,
        status: user.status,
        baseDays: user.baseDays,
        timezone: user.timezone,
        showInRanking: user.showInRanking,
      },
    });
  } catch (err: unknown) {
    console.error("Erro no cadastro:", err);
    return NextResponse.json(
      { error: "Erro interno no servidor ao realizar cadastro." },
      { status: 500 }
    );
  }
}

