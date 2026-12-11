import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { DEMO_SESSION } from "@/lib/demo-session";

export const AUTH_COOKIE_NAME = "auth-token";

export async function getAuthToken(): Promise<string | undefined> {
  try {
    const cookieStore = await cookies();
    return cookieStore.get(AUTH_COOKIE_NAME)?.value;
  } catch {
    return undefined;
  }
}

export function getSecretKey() {
  const secret = process.env.AUTH_SECRET;

  // Se estivermos na fase de build do Next.js (next build), não derruba o build
  const isBuildPhase =
    process.env.NEXT_PHASE === "phase-production-build" ||
    process.env.npm_lifecycle_event === "build";

  if (!secret || secret.length < 32) {
    if (process.env.NODE_ENV === "production" && !isBuildPhase) {
      throw new Error(
        "FATAL DE SEGURANÇA: AUTH_SECRET deve ser fornecido via variável de ambiente com no mínimo 32 caracteres em runtime de produção."
      );
    }
    // Fallback permitido apenas em desenvolvimento local ou durante fase de build
    return new TextEncoder().encode("chave-secreta-local-dev-organize-estudo-32-chars-ok");
  }
  return new TextEncoder().encode(secret);
}

export interface SessionPayload {
  isDemo?: boolean;
  userId: string;
  email: string;
  displayName: string;
  role?: string; // "USER" | "ADMIN"
  tokenVersion?: number; // Invalidação de sessão pós-logout / troca de senha
}

export async function signSessionToken(payload: SessionPayload): Promise<string> {
  return await new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(getSecretKey());
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    return payload as unknown as SessionPayload;
  } catch {
    return null;
  }
}

export async function signDemoSessionToken(): Promise<string> {
  return new SignJWT(DEMO_SESSION)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("2h")
    .sign(getSecretKey());
}

export async function hashPassword(password: string): Promise<string> {
  return await bcrypt.hash(password, 12);
}

export async function comparePassword(password: string, hash: string): Promise<boolean> {
  return await bcrypt.compare(password, hash);
}

export async function setAuthCookie(token: string) {
  const cookieStore = await cookies();
  cookieStore.set(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 30 * 24 * 60 * 60, // 30 dias
  });
}

export async function setDemoAuthCookie(token: string) {
  const cookieStore = await cookies();
  cookieStore.set(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 2 * 60 * 60,
  });
}

export async function clearAuthCookie() {
  try {
    const cookieStore = await cookies();
    cookieStore.set(AUTH_COOKIE_NAME, "", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 0,
    });
  } catch {
    // Ignore se invocado fora de contexto de headers
  }
}

export type AuthSessionResult =
  | { status: "authenticated"; session: SessionPayload }
  | { status: "unauthenticated"; reason: "no_token" | "invalid_token" | "revoked" | "suspended" }
  | { status: "db_unavailable"; error: unknown };

/**
 * Avalia o status detalhado da sessão do usuário:
 * - Em falha de banco: status = 'db_unavailable' (para resposta 503, fail-closed)
 * - Em token revogado/inválido: status = 'unauthenticated'
 * - Em sessão válida: status = 'authenticated'
 */
export async function getSessionStatus(): Promise<AuthSessionResult> {
  let token: string | undefined;
  try {
    const cookieStore = await cookies();
    token = cookieStore.get(AUTH_COOKIE_NAME)?.value;
  } catch {
    return { status: "unauthenticated", reason: "no_token" };
  }
  if (!token) return { status: "unauthenticated", reason: "no_token" };

  const payload = await verifySessionToken(token);
  if (!payload || !payload.userId) return { status: "unauthenticated", reason: "invalid_token" };

  if (payload.isDemo === true) {
    return { status: "authenticated", session: DEMO_SESSION };
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: { id: true, status: true, role: true, tokenVersion: true },
    });

    if (!user || user.status === "SUSPENDED") {
      await clearAuthCookie();
      return { status: "unauthenticated", reason: "suspended" };
    }

    // Se o token contém tokenVersion e for diferente do banco, sessão foi revogada (Logout/Troca de senha)
    if (
      payload.tokenVersion !== undefined &&
      user.tokenVersion !== payload.tokenVersion
    ) {
      await clearAuthCookie();
      return { status: "unauthenticated", reason: "revoked" };
    }

    return {
      status: "authenticated",
      session: {
        ...payload,
        role: user.role,
        tokenVersion: user.tokenVersion,
      },
    };
  } catch (err) {
    console.error("Erro ao validar sessão no banco (Fail-Closed ativado):", err);
    return { status: "db_unavailable", error: err };
  }
}

/**
 * Obtém a sessão do usuário e valida tokenVersion contra o banco de dados.
 * REGRA FAIL-CLOSED: Em caso de falha de banco, retorna estritamente null (nunca o payload).
 */
export async function getSession(): Promise<SessionPayload | null> {
  const result = await getSessionStatus();
  if (result.status === "authenticated") {
    return result.session;
  }
  return null;
}


