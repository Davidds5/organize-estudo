import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";

const AUTH_COOKIE_NAME = "auth-token";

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

/**
 * Obtém a sessão do usuário e valida tokenVersion contra o banco de dados.
 * Garante que tokens emitidos antes de logout ou troca de senha sejam revogados instantaneamente.
 */
export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(AUTH_COOKIE_NAME)?.value;
  if (!token) return null;

  const payload = await verifySessionToken(token);
  if (!payload || !payload.userId) return null;

  try {
    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: { id: true, status: true, role: true, tokenVersion: true },
    });

    if (!user || user.status === "SUSPENDED") {
      await clearAuthCookie();
      return null;
    }

    // Se o token contém tokenVersion e for diferente do banco, sessão foi revogada (Logout/Troca de senha)
    if (
      payload.tokenVersion !== undefined &&
      user.tokenVersion !== payload.tokenVersion
    ) {
      await clearAuthCookie();
      return null;
    }

    return {
      ...payload,
      role: user.role,
      tokenVersion: user.tokenVersion,
    };
  } catch (err) {
    console.error("Erro ao validar sessão no banco:", err);
    // Em caso de falha de conexão, se o token JWT é criptograficamente válido, retorna payload básico
    return payload;
  }
}

export { AUTH_COOKIE_NAME };
