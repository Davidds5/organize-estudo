import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const MAX_BACKUPS_PER_USER = 7;

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  if (session.isDemo) {
    return NextResponse.json({ backups: [] }, { headers: { "Cache-Control": "no-store" } });
  }

  const backups = await prisma.studyBackup.findMany({
    where: { userId: session.userId },
    orderBy: { createdAt: "desc" },
    take: MAX_BACKUPS_PER_USER,
    select: {
      id: true,
      reason: true,
      createdAt: true,
      data: true,
    },
  });

  const formatted = backups.map((b) => {
    const d = b.data as any;
    return {
      id: b.id,
      reason: b.reason,
      createdAt: b.createdAt,
      summary: {
        recordsCount: Array.isArray(d?.records) ? d.records.length : 0,
        tasksCount: Array.isArray(d?.tasks) ? d.tasks.length : 0,
        monthsCount: Array.isArray(d?.months) ? d.months.length : 0,
      },
    };
  });

  return NextResponse.json(
    { backups: formatted },
    {
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate",
        Pragma: "no-cache",
      },
    }
  );
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const rate = await checkRateLimit(`backup:post:${session.userId}`, 10, 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Muitas requisições de backup. Aguarde ${rate.retryAfterSeconds}s.` },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } }
    );
  }

  try {
    let reason = "MANUAL";
    try {
      const body = await request.json();
      if (body?.reason) reason = String(body.reason);
    } catch {
      // Usa padrão
    }

    // Coleta o estado completo atual do usuário no banco
    const [user, records, tasks, months, preference] = await Promise.all([
      prisma.user.findUnique({
        where: { id: session.userId },
        select: { id: true, email: true, baseDays: true, targetDays: true },
      }),
      prisma.studyRecord.findMany({
        where: { userId: session.userId },
        orderBy: { date: "desc" },
      }),
      prisma.studyTask.findMany({
        where: { userId: session.userId },
        include: { subtasks: true },
        orderBy: { order: "asc" },
      }),
      prisma.studyMonth.findMany({
        where: { userId: session.userId },
        orderBy: { month: "asc" },
      }),
      prisma.userPreference.findUnique({
        where: { userId: session.userId },
      }),
    ]);

    const snapshotData = {
      exportedAt: new Date().toISOString(),
      user,
      records,
      tasks,
      months,
      preference,
    };

    const newBackup = await prisma.studyBackup.create({
      data: {
        userId: session.userId,
        reason,
        data: snapshotData,
      },
      select: {
        id: true,
        reason: true,
        createdAt: true,
      },
    });

    // Manter estritamente os últimos 7 backups: remover os mais antigos
    const allBackups = await prisma.studyBackup.findMany({
      where: { userId: session.userId },
      orderBy: { createdAt: "desc" },
      select: { id: true },
    });

    if (allBackups.length > MAX_BACKUPS_PER_USER) {
      const toDelete = allBackups.slice(MAX_BACKUPS_PER_USER).map((b) => b.id);
      await prisma.studyBackup.deleteMany({
        where: { id: { in: toDelete } },
      });
    }

    return NextResponse.json({ ok: true, backup: newBackup }, { status: 201 });
  } catch (err) {
    console.error("Erro ao criar snapshot de backup:", err);
    return NextResponse.json({ error: "Erro ao criar backup na nuvem" }, { status: 500 });
  }
}

