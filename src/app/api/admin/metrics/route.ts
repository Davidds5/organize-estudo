import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Página não encontrada" }, { status: 404 });
    }

    // Validação estrita no banco: Não-admin recebe 404
    const adminUser = await prisma.user.findUnique({
      where: { id: session.userId },
      select: { id: true, email: true, role: true, status: true },
    });

    if (!adminUser || adminUser.role !== "ADMIN" || adminUser.status === "SUSPENDED") {
      return NextResponse.json({ error: "Página não encontrada" }, { status: 404 });
    }

    const now = new Date();
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const sevenDaysAgoStr = sevenDaysAgo.toISOString().slice(0, 10);

    // 1. Estatísticas Agregadas
    const [
      totalUsers,
      newUsers7d,
      newUsers30d,
      adminsCount,
      suspendedCount,
      rankingCount,
      totalRecords,
      totalHoursSum,
      activeUsersList,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { createdAt: { gte: sevenDaysAgo } } }),
      prisma.user.count({ where: { createdAt: { gte: thirtyDaysAgo } } }),
      prisma.user.count({ where: { role: "ADMIN" } }),
      prisma.user.count({ where: { status: "SUSPENDED" } }),
      prisma.user.count({ where: { showInRanking: true, status: "ACTIVE" } }),
      prisma.studyRecord.count(),
      prisma.studyRecord.aggregate({ _sum: { hours: true } }),
      prisma.studyRecord.groupBy({
        by: ["userId"],
        where: { date: { gte: sevenDaysAgoStr } },
      }),
    ]);

    const activeUsers7d = activeUsersList.length;
    const totalHours = Number((totalHoursSum._sum.hours || 0).toFixed(1));

    // 2. Gráfico de Novos Cadastros por Dia (Últimos 14 dias)
    const registrationsByDay: { dateStr: string; label: string; count: number }[] = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const startOfDay = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0);
      const endOfDay = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);
      const dd = String(d.getDate()).padStart(2, "0");
      const mm = String(d.getMonth() + 1).padStart(2, "0");

      const count = await prisma.user.count({
        where: {
          createdAt: {
            gte: startOfDay,
            lte: endOfDay,
          },
        },
      });

      registrationsByDay.push({
        dateStr: `${d.getFullYear()}-${mm}-${dd}`,
        label: `${dd}/${mm}`,
        count,
      });
    }

    // 3. Lista Completa de Usuários com Agregações
    const users = await prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        displayName: true,
        email: true,
        role: true,
        status: true,
        baseDays: true,
        showInRanking: true,
        targetDays: true,
        createdAt: true,
        studyRecords: {
          select: {
            date: true,
            hours: true,
          },
          orderBy: { date: "desc" },
        },
        _count: {
          select: {
            studyRecords: true,
            tasks: true,
          },
        },
      },
    });

    const formattedUsers = users.map((u) => {
      const lastRecord = u.studyRecords[0]?.date || null;
      const totalHoursUser = Number(
        u.studyRecords.reduce((acc, r) => acc + (r.hours || 0), 0).toFixed(1)
      );
      const recordsCountUser = u._count.studyRecords;
      const tasksCountUser = u._count.tasks;

      const hasRecentActivity = u.studyRecords.some((r) => r.date >= sevenDaysAgoStr);

      return {
        id: u.id,
        name: u.name,
        displayName: u.displayName,
        email: u.email,
        role: u.role,
        status: u.status,
        baseDays: u.baseDays,
        showInRanking: u.showInRanking,
        targetDays: u.targetDays,
        createdAt: u.createdAt.toISOString(),
        lastRecordDate: lastRecord,
        totalHours: totalHoursUser,
        recordsCount: recordsCountUser,
        tasksCount: tasksCountUser,
        isActive7d: hasRecentActivity,
        isCurrentAdmin: u.id === adminUser.id,
      };
    });

    // 4. Logs de Auditoria Recentes
    const recentLogs = await prisma.adminLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 30,
    });

    // 5. Denúncias / Reports
    const reports = await prisma.rankingReport.findMany({
      orderBy: { createdAt: "desc" },
      take: 20,
    });

    return NextResponse.json({
      ok: true,
      metrics: {
        overview: {
          total: totalUsers,
          newLast7Days: newUsers7d,
          newLast30Days: newUsers30d,
          activeLast7Days: activeUsers7d,
          adminsCount,
          suspendedCount,
          rankingCount,
        },
        studyVolume: {
          totalHours,
          totalRecords,
        },
        registrationsByDay,
        users: formattedUsers,
        recentLogs,
        reports,
      },
    });
  } catch (err: unknown) {
    console.error("Erro ao carregar métricas de admin:", err);
    return NextResponse.json(
      { error: "Erro interno no servidor" },
      { status: 500 }
    );
  }
}
