import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await getSession();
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
          },
          orderBy: {
            date: "desc",
          },
        },
      },
    });

    const now = new Date();
    // 7 dias atrás em formato YYYY-MM-DD
    const sevenDaysAgoDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const sevenDaysAgoStr = sevenDaysAgoDate.toISOString().slice(0, 10);
    const todayStr = now.toISOString().slice(0, 10);

    const leaderboard = users.map((u) => {
      // Agrupar horas por dia para aplicar limite de 12h/dia
      const hoursByDate = new Map<string, number>();
      for (const rec of u.studyRecords) {
        if (!rec.date) continue;
        const current = hoursByDate.get(rec.date) || 0;
        hoursByDate.set(rec.date, current + (rec.hours || 0));
      }

      let hoursThisWeek = 0;
      let daysThisWeek = 0;
      let hoursTotal = 0;

      for (const [dateStr, rawHours] of hoursByDate.entries()) {
        const cappedHours = Math.min(12, rawHours);
        hoursTotal += cappedHours;

        if (dateStr >= sevenDaysAgoStr) {
          hoursThisWeek += cappedHours;
          if (cappedHours > 0) {
            daysThisWeek++;
          }
        }
      }

      // Cálculo de streak consecutivo
      let streakDays = 0;
      const checkDate = new Date(now);

      // Se não estudou hoje, checar a partir de ontem
      if (!hoursByDate.has(todayStr)) {
        checkDate.setDate(checkDate.getDate() - 1);
      }

      for (let i = 0; i < 365; i++) {
        const dStr = checkDate.toISOString().slice(0, 10);
        if (hoursByDate.has(dStr) && (hoursByDate.get(dStr) || 0) > 0) {
          streakDays++;
          checkDate.setDate(checkDate.getDate() - 1);
        } else {
          break;
        }
      }

      return {
        id: u.id,
        name: u.displayName,
        avatarUrl: u.avatarUrl || undefined,
        hoursThisWeek: Number(hoursThisWeek.toFixed(1)),
        hoursTotal: Number(hoursTotal.toFixed(1)),
        streakDays,
        daysThisWeek,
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
