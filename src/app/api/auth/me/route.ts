import { NextResponse } from "next/server";
import { getDemoUser } from "@/lib/demo-fixtures";
import { getSessionStatus } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const authStatus = await getSessionStatus();

  if (authStatus.status === "db_unavailable") {
    return NextResponse.json(
      { error: "Serviço temporariamente indisponível. Tente novamente em instantes." },
      { status: 503, headers: { "Retry-After": "10" } }
    );
  }

  if (authStatus.status !== "authenticated") {
    return NextResponse.json({ user: null }, { status: 401 });
  }

  const session = authStatus.session;

  if (session.isDemo) {
    return NextResponse.json({ user: getDemoUser() }, { headers: { "Cache-Control": "no-store" } });
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: session.userId },
      select: {
        id: true,
        name: true,
        displayName: true,
        email: true,
        role: true,
        status: true,
        baseDays: true,
        timezone: true,
        showInRanking: true,
        targetDays: true,
        acceptedTermsAt: true,
        termsVersion: true,
        migratedAt: true,
        createdAt: true,
      },
    });

    if (!user || user.status === "SUSPENDED") {
      return NextResponse.json({ user: null, error: "Conta suspensa ou inexistente" }, { status: 401 });
    }

    return NextResponse.json({ user });
  } catch (err) {
    console.error("Erro no GET /api/auth/me:", err);
    return NextResponse.json(
      { error: "Serviço temporariamente indisponível. Tente novamente em instantes." },
      { status: 503, headers: { "Retry-After": "10" } }
    );
  }
}

