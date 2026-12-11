import { NextResponse } from "next/server";
import { getDemoMonths, getDemoRecords, getDemoTasks, getDemoUser } from "@/lib/demo-fixtures";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  if (session.isDemo) {
    const now = new Date();
    const records = getDemoRecords(now);
    const date = records[0].date;
    return NextResponse.json({
      version: "saas-v1",
      exportedAt: now.toISOString(),
      user: getDemoUser(now),
      records: records.reverse(),
      tasks: getDemoTasks(now),
      months: getDemoMonths(),
    }, {
      headers: {
        "Cache-Control": "no-store",
        "Content-Disposition": `attachment; filename="organize-estudo-demo-${date}.json"`,
      },
    });
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: session.userId },
      select: {
        id: true,
        name: true,
        displayName: true,
        email: true,
        timezone: true,
        targetDays: true,
        createdAt: true,
      },
    });

    const records = await prisma.studyRecord.findMany({
      where: { userId: session.userId },
      orderBy: { date: "asc" },
    });

    const tasks = await prisma.studyTask.findMany({
      where: { userId: session.userId },
      include: { subtasks: true },
      orderBy: { order: "asc" },
    });

    const months = await prisma.studyMonth.findMany({
      where: { userId: session.userId },
      orderBy: { month: "asc" },
    });

    const exportPayload = {
      version: "saas-v1",
      exportedAt: new Date().toISOString(),
      user,
      records,
      tasks,
      months,
    };

    return new NextResponse(JSON.stringify(exportPayload, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Content-Disposition": `attachment; filename="organize-estudo-backup-${new Date().toISOString().split("T")[0]}.json"`,
      },
    });
  } catch (err) {
    console.error("Erro na exportação:", err);
    return NextResponse.json({ error: "Erro ao gerar exportação" }, { status: 500 });
  }
}

