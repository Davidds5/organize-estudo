import { NextResponse } from "next/server";
import { getDemoPreference } from "@/lib/demo-fixtures";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  if (session.isDemo) {
    return NextResponse.json({ preference: getDemoPreference(), isDemo: true }, { headers: { "Cache-Control": "no-store" } });
  }

  const preference = await prisma.userPreference.findUnique({
    where: { userId: session.userId },
  });

  return NextResponse.json(
    {
      preference: preference || {
        settings: null,
        pomodoro: null,
        focusNotes: "",
      },
    },
    {
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate",
        Pragma: "no-cache",
      },
    }
  );
}

export async function PUT(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const rate = await checkRateLimit(`pref:put:${session.userId}`, 60, 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Muitas requisições. Aguarde ${rate.retryAfterSeconds}s.` },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } }
    );
  }

  try {
    const body = await request.json();
    const { settings, pomodoro, focusNotes } = body;

    const updated = await prisma.userPreference.upsert({
      where: { userId: session.userId },
      create: {
        userId: session.userId,
        settings: settings ?? undefined,
        pomodoro: pomodoro ?? undefined,
        focusNotes: typeof focusNotes === "string" ? focusNotes : undefined,
      },
      update: {
        ...(settings !== undefined ? { settings } : {}),
        ...(pomodoro !== undefined ? { pomodoro } : {}),
        ...(typeof focusNotes === "string" ? { focusNotes } : {}),
      },
    });

    return NextResponse.json({ ok: true, preference: updated });
  } catch (err) {
    console.error("Erro ao salvar preferências do usuário:", err);
    return NextResponse.json(
      { error: "Erro interno ao salvar preferências" },
      { status: 500 }
    );
  }
}

