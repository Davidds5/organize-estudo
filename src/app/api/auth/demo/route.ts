import { NextResponse } from "next/server";
import { setDemoAuthCookie, signDemoSessionToken } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";

export async function POST(request: Request) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "anonymous-client";

  const rate = await checkRateLimit(`demo-login:${ip}`, 10, 60 * 1000, { skipPostgres: true });
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Muitas tentativas. Aguarde ${rate.retryAfterSeconds}s.` },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } }
    );
  }

  await setDemoAuthCookie(await signDemoSessionToken());
  return NextResponse.json({ ok: true, isDemo: true });
}
