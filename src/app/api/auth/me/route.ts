import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ user: null }, { status: 401 });
  }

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
}

