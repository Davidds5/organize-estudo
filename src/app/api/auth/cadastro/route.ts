import { NextResponse } from "next/server";
import { DEMO_SESSION } from "@/lib/demo-session";
import { prisma } from "@/lib/prisma";
import { signupSchema, sanitizeSignupRef } from "@/lib/validations";
import { hashPassword, signSessionToken, setAuthCookie } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { DEFAULT_MONTH_MODULES, DEFAULT_TASKS_SEED } from "@/lib/default-curriculum";
import { INITIAL_TASKS_SEED } from "@/lib/storage";

export async function POST(request: Request) {
  try {
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0] || "127.0.0.1";
    // Limite de 60 cadastros por minuto por IP (permite uso compartilhado em redes locais e benchmarks)
    const rate = await checkRateLimit(`cadastro:${ip}`, 60, 60 * 1000);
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

    const { name, displayName, email, password, startTemplate, timezone, showInRanking, ref } = parsed.data;
    if (email === DEMO_SESSION.email) {
      return NextResponse.json({ error: "Este e-mail é reservado ao modo demonstração." }, { status: 400 });
    }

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

    // Cria o usuário e faz o seed padrão se solicitado usando createMany em lote
    const user = await prisma.$transaction(
      async (tx) => {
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
            showInRanking: Boolean(showInRanking),
            signupRef: sanitizeSignupRef(ref),
            targetDays: 180,
            acceptedTermsAt: new Date(),
            termsVersion: "2026-11-06",
          },
        });

        if (startTemplate === "standard") {
          // Prepara todos os dados em memória para inserção atômica em lote (createMany)
          const monthsData = DEFAULT_MONTH_MODULES.map((m) => ({
            userId: newUser.id,
            month: m.month,
            title: m.title,
            subtitle: m.subtitle,
            weeks: m.weeks,
            focus: m.focus,
            milestone: m.milestone,
            userEdited: false,
          }));

          const tasksData: Array<{
            id: string;
            userId: string;
            month: number;
            week: number;
            category: string;
            title: string;
            description: string;
            status: string;
            order: number;
            estimatedHours: number;
            spentHours: number;
            userEdited: boolean;
          }> = [];

          const subtasksData: Array<{
            id: string;
            taskId: string;
            title: string;
            completed: boolean;
          }> = [];

          for (const t of DEFAULT_TASKS_SEED) {
            const tmpl = INITIAL_TASKS_SEED.find(
              (item) => item.month === t.month && item.week === t.week && item.order === t.order
            );
            const templateKey = tmpl ? tmpl.id : `task_m${t.month}_w${t.week}_ord${t.order}`;
            const taskId = `${templateKey}_${newUser.id}`;

            tasksData.push({
              id: taskId,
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
            });

            if (t.subtasks && t.subtasks.length > 0) {
              for (let idx = 0; idx < t.subtasks.length; idx++) {
                const st = t.subtasks[idx];
                subtasksData.push({
                  id: `sub_${taskId}_${idx + 1}`,
                  taskId,
                  title: st.title,
                  completed: st.completed,
                });
              }
            }
          }

          // Executa em apenas 3 operações em lote de alta performance
          await tx.studyMonth.createMany({ data: monthsData, skipDuplicates: true });
          await tx.studyTask.createMany({ data: tasksData, skipDuplicates: true });
          if (subtasksData.length > 0) {
            await tx.studySubtask.createMany({ data: subtasksData, skipDuplicates: true });
          }
        }

        return newUser;
      },
      { maxWait: 10000, timeout: 30000 }
    );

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
    if ((err as any)?.code === "P2002") {
      return NextResponse.json(
        { error: "Este e-mail já está cadastrado." },
        { status: 409 }
      );
    }
    console.error("Erro no cadastro:", err);
    return NextResponse.json(
      { error: "Erro interno no servidor ao realizar cadastro." },
      { status: 500 }
    );
  }
}

