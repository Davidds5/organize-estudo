import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { calculateUserRankingMetrics } from "@/lib/fairRanking";
import { checkRateLimit } from "@/lib/rate-limit";
import { getAuthToken, verifySessionToken } from "@/lib/auth";

export const dynamic = "force-dynamic";

const rules = {
  title: "Regras Oficiais do Ranking Justo",
  description:
    "Horas via Pomodoro contam integralmente. Horas de lançamento manual têm limite de 2h/dia no ranking. Limite global de 12h/dia.",
};

export async function GET(request: Request) {
  const token = await getAuthToken();
  if (token && (await verifySessionToken(token))?.isDemo) {
    return NextResponse.json({ ok: true, updatedAt: new Date().toISOString(), rules, leaderboard: [] }, {
      headers: { "Cache-Control": "no-store" },
    });
  }

  // Rate limiting público por IP (60 req/min)
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "anonymous-client";

  const rate = await checkRateLimit(`public:ranking:${ip}`, 60, 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Muitas consultas. Aguarde ${rate.retryAfterSeconds}s.` },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } }
    );
  }

  try {
    // Busca estritamente usuários com opt-in ativo (showInRanking: true) e ativos
    const users = await prisma.user.findMany({
      where: {
        showInRanking: true,
        status: "ACTIVE",
      },
      select: {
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

    const leaderboard = users.map((u, index) => {
      const metrics = calculateUserRankingMetrics(u.studyRecords, now);

      return {
        // ID anônimo posicional — NUNCA expõe o CUID ou ID real do banco
        anonymousId: `student-${index + 1}`,
        displayName: u.displayName,
        avatarUrl: u.avatarUrl || null,
        hoursThisWeek: metrics.hoursThisWeek,
        hoursTotal: metrics.hoursTotal,
        streakDays: metrics.streakDays,
        daysThisWeek: metrics.daysThisWeek,
        goal: "Meta 180 Dias • Clovin DEV",
      };
    });

    // Ordenação: dias na semana (constância), depois horas da semana, depois horas totais
    leaderboard.sort((a, b) => {
      if (b.daysThisWeek !== a.daysThisWeek) {
        return b.daysThisWeek - a.daysThisWeek;
      }
      if (b.hoursThisWeek !== a.hoursThisWeek) {
        return b.hoursThisWeek - a.hoursThisWeek;
      }
      return b.hoursTotal - a.hoursTotal;
    });

    // Adiciona posição no ranking
    const rankedList = leaderboard.map((item, idx) => ({
      position: idx + 1,
      ...item,
    }));

    const response = NextResponse.json({
      ok: true,
      updatedAt: now.toISOString(),
      rules,
      leaderboard: rankedList,
    });

    // Cache público de 60 segundos conforme solicitado
    response.headers.set("Cache-Control", "public, s-maxage=60, stale-while-revalidate=120");

    return response;
  } catch (err: unknown) {
    console.error("Erro na API pública de ranking:", err);
    return NextResponse.json(
      { error: "Erro ao consultar ranking público." },
      { status: 500 }
    );
  }
}

