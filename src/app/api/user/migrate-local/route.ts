import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { localMigrationSchema } from "@/lib/validations";
import { checkRateLimit } from "@/lib/rate-limit";

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  // Rate limit: máx 5 migrações por hora por usuário
  const rate = await checkRateLimit(`migrate:${session.userId}`, 5, 60 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Muitas tentativas de migração. Aguarde ${rate.retryAfterSeconds}s.` },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } }
    );
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: session.userId },
    });

    if (!user) {
      return NextResponse.json({ error: "Usuário não encontrado" }, { status: 404 });
    }

    const body = await request.json();
    const parsed = localMigrationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Dados locais inválidos para migração", details: parsed.error.issues },
        { status: 400 }
      );
    }

    const { records, tasks, months } = parsed.data;

    // Idempotência: buscar registros já existentes no banco para este usuário
    const existingRecords = await prisma.studyRecord.findMany({
      where: { userId: session.userId },
      select: { date: true, hours: true },
    });
    const existingDateSet = new Set(existingRecords.map((r) => r.date));

    let importedRecordsCount = 0;
    let totalImportedHours = 0;

    await prisma.$transaction(async (tx) => {
      // 1. Inserir apenas registros de dias que ainda não existem
      for (const rec of records) {
        if (!existingDateSet.has(rec.date)) {
          await tx.studyRecord.create({
            data: {
              userId: session.userId,
              date: rec.date,
              hours: rec.hours,
              topics: rec.topics,
              dayType: rec.dayType,
              rating: rec.rating ?? null,
              notes: rec.notes ?? null,
              taskId: rec.taskId ?? null,
              taskTitle: rec.taskTitle ?? null,
            },
          });
          importedRecordsCount += 1;
          totalImportedHours += rec.hours;
        }
      }

      // 2. Se o usuário enviou meses e não tem meses configurados
      if (months && months.length > 0) {
        const countMonths = await tx.studyMonth.count({ where: { userId: session.userId } });
        if (countMonths === 0) {
          for (const m of months) {
            await tx.studyMonth.create({
              data: {
                userId: session.userId,
                month: m.month,
                title: m.title,
                subtitle: m.subtitle ?? null,
                weeks: m.weeks ?? null,
                focus: m.focus ?? null,
                milestone: m.milestone ?? null,
              },
            });
          }
        }
      }

      // 3. Se o usuário enviou tarefas customizadas e não tem tarefas
      if (tasks && tasks.length > 0) {
        const countTasks = await tx.studyTask.count({ where: { userId: session.userId } });
        if (countTasks === 0) {
          for (const t of tasks) {
            await tx.studyTask.create({
              data: {
                userId: session.userId,
                month: t.month,
                week: t.week,
                category: t.category,
                title: t.title,
                description: t.description ?? null,
                status: t.status,
                order: t.order ?? 0,
                estimatedHours: t.estimatedHours ?? 2.0,
                spentHours: t.spentHours ?? 0,
                link: t.link ?? null,
                notes: t.notes ?? null,
                isCustom: t.isCustom ?? false,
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

      // 4. Marca o usuário com migratedAt
      await tx.user.update({
        where: { id: session.userId },
        data: { migratedAt: new Date() },
      });
    });

    // Calcular novo total no banco
    const allRecords = await prisma.studyRecord.findMany({
      where: { userId: session.userId },
      select: { date: true, hours: true },
    });
    const distinctDays = new Set(allRecords.map((r) => r.date)).size;
    const finalTotalHours = allRecords.reduce((acc, r) => acc + r.hours, 0);

    return NextResponse.json({
      ok: true,
      summary: {
        recordsReceived: records.length,
        recordsImported: importedRecordsCount,
        hoursImported: totalImportedHours,
        totalDistinctDays: distinctDays,
        totalHoursInAccount: finalTotalHours,
        migratedAt: new Date().toISOString(),
      },
    });
  } catch (err) {
    console.error("Erro na migração local:", err);
    return NextResponse.json({ error: "Erro ao migrar dados locais para o banco." }, { status: 500 });
  }
}

