import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const rate = await checkRateLimit(`backup:restore:${session.userId}`, 5, 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Aguarde ${rate.retryAfterSeconds}s antes de restaurar outro backup.` },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } }
    );
  }

  try {
    const body = await request.json();
    const { backupId } = body;

    if (!backupId || typeof backupId !== "string") {
      return NextResponse.json({ error: "ID de backup inválido" }, { status: 400 });
    }

    const backup = await prisma.studyBackup.findFirst({
      where: { id: backupId, userId: session.userId },
    });

    if (!backup) {
      return NextResponse.json({ error: "Backup não encontrado" }, { status: 404 });
    }

    const data = backup.data as any;
    if (!data) {
      return NextResponse.json({ error: "Dados de backup corrompidos" }, { status: 400 });
    }

    const summary = {
      recordsRestored: 0,
      tasksRestored: 0,
      monthsRestored: 0,
    };

    await prisma.$transaction(async (tx) => {
      // 1. Restauração Aditiva de Módulos (NUNCA sobrescreve userEdited = true)
      if (Array.isArray(data.months)) {
        for (const m of data.months) {
          const existingMonth = await tx.studyMonth.findFirst({
            where: { userId: session.userId, month: m.month },
          });

          if (!existingMonth) {
            await tx.studyMonth.create({
              data: {
                userId: session.userId,
                month: m.month,
                title: m.title,
                subtitle: m.subtitle ?? null,
                weeks: m.weeks ?? null,
                focus: m.focus ?? null,
                milestone: m.milestone ?? null,
                userEdited: m.userEdited ?? false,
              },
            });
            summary.monthsRestored++;
          }
        }
      }

      // 2. Restauração Aditiva de Tarefas (NUNCA sobrescreve userEdited = true)
      if (Array.isArray(data.tasks)) {
        for (const t of data.tasks) {
          const existingTask = await tx.studyTask.findFirst({
            where: {
              userId: session.userId,
              OR: [
                { id: t.id },
                { title: t.title, month: t.month },
              ],
            },
          });

          if (!existingTask) {
            await tx.studyTask.create({
              data: {
                userId: session.userId,
                month: t.month,
                week: t.week,
                category: t.category,
                title: t.title,
                description: t.description ?? null,
                status: t.status ?? "pending",
                order: t.order ?? 0,
                estimatedHours: t.estimatedHours ?? 2.0,
                spentHours: t.spentHours ?? 0.0,
                isCustom: t.isCustom ?? false,
                userEdited: t.userEdited ?? false,
                completedAt: t.completedAt ? new Date(t.completedAt) : null,
                subtasks: Array.isArray(t.subtasks) && t.subtasks.length > 0
                  ? {
                      create: t.subtasks.map((st: any) => ({
                        title: st.title,
                        completed: st.completed ?? false,
                      })),
                    }
                  : undefined,
              },
            });
            summary.tasksRestored++;
          }
        }
      }

      // 3. Restauração Aditiva de Registros de Estudo
      if (Array.isArray(data.records)) {
        for (const r of data.records) {
          const existingRecord = await tx.studyRecord.findFirst({
            where: {
              userId: session.userId,
              date: r.date,
              hours: r.hours,
            },
          });

          if (!existingRecord) {
            await tx.studyRecord.create({
              data: {
                userId: session.userId,
                date: r.date,
                hours: r.hours,
                topics: r.topics || [],
                dayType: r.dayType || "trabalho",
                rating: r.rating ?? null,
                notes: r.notes ?? null,
                taskId: r.taskId ?? null,
                taskTitle: r.taskTitle ?? null,
              },
            });
            summary.recordsRestored++;
          }
        }
      }

      // 4. Preferências
      if (data.preference) {
        await tx.userPreference.upsert({
          where: { userId: session.userId },
          create: {
            userId: session.userId,
            settings: data.preference.settings,
            pomodoro: data.preference.pomodoro,
            focusNotes: data.preference.focusNotes,
          },
          update: {
            settings: data.preference.settings,
            pomodoro: data.preference.pomodoro,
            focusNotes: data.preference.focusNotes,
          },
        });
      }
    });

    return NextResponse.json({
      ok: true,
      message: "Backup restaurado com sucesso em modo aditivo.",
      summary,
    });
  } catch (err) {
    console.error("Erro ao restaurar backup:", err);
    return NextResponse.json({ error: "Erro interno ao restaurar backup" }, { status: 500 });
  }
}

