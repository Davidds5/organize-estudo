import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { calculateUserRankingMetrics } from "@/lib/fairRanking";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await getSession();
    if (session?.isDemo) {
      return NextResponse.json({ ok: true, leaderboard: [] }, {
        headers: { "Cache-Control": "no-store" },
      });
    }
    const currentUserId = session?.userId;

    // Buscar apenas usuários que ativaram showInRanking e estão com status ACTIVE
    const users = await prisma.user.findMany({
      where: {
        showInRanking: true,
        status: "ACTIVE",
      },
      select: {
        id: true,
        displayName: true,
        avatarUrl: true,
        studyRecords: {
          select: {
            date: true,
            hours: true,
            source: true,
            notes: true,
            topics: true,
          },
          orderBy: {
            date: "desc",
          },
        },
      },
    });

    const now = new Date();

    const leaderboard = users.map((u) => {
      const metrics = calculateUserRankingMetrics(u.studyRecords, now);

      return {
        id: u.id,
        name: u.displayName,
        avatarUrl: u.avatarUrl || undefined,
        hoursThisWeek: metrics.hoursThisWeek,
        hoursTotal: metrics.hoursTotal,
        streakDays: metrics.streakDays,
        daysThisWeek: metrics.daysThisWeek,
        currentGoal: "Meta 180 Dias • Clovin DEV",
        isCurrentUser: u.id === currentUserId,
      };
    });

    // Ordenação: dias estudados na semana (constância), depois horas da semana, depois horas totais
    leaderboard.sort((a, b) => {
      if (b.daysThisWeek !== a.daysThisWeek) {
        return b.daysThisWeek - a.daysThisWeek;
      }
      if (b.hoursThisWeek !== a.hoursThisWeek) {
        return b.hoursThisWeek - a.hoursThisWeek;
      }
      return b.hoursTotal - a.hoursTotal;
    });

    const response = NextResponse.json({
      ok: true,
      leaderboard: leaderboard.map((item) => ({
        id: item.id,
        name: item.name,
        avatarUrl: item.avatarUrl,
        hoursThisWeek: item.hoursThisWeek,
        hoursTotal: item.hoursTotal,
        streakDays: item.streakDays,
        currentGoal: item.currentGoal,
        isCurrentUser: item.isCurrentUser,
      })),
    });

    // Cache curto de 30s
    response.headers.set("Cache-Control", "public, s-maxage=30, stale-while-revalidate=60");

    return response;
  } catch (err: unknown) {
    console.error("Erro ao carregar leaderboard:", err);
    return NextResponse.json(
      { error: "Erro ao carregar ranking da comunidade" },
      { status: 500 }
    );
  }
}
