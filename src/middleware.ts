import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { jwtVerify } from "jose";

const AUTH_COOKIE_NAME = "auth-token";

function getSecretKey() {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) {
    if (process.env.NODE_ENV === "production") {
      throw new Error(
        "FATAL DE SEGURANÇA: AUTH_SECRET deve ser fornecido via variável de ambiente com no mínimo 32 caracteres em produção."
      );
    }
    return new TextEncoder().encode("chave-secreta-local-dev-organize-estudo-32-chars-ok");
  }
  return new TextEncoder().encode(secret);
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // SEC-07: Proteção CSRF Defense-in-Depth para endpoints de API mutantes (POST, PUT, DELETE, PATCH)
  const method = request.method.toUpperCase();
  const isMutation = ["POST", "PUT", "DELETE", "PATCH"].includes(method);
  if (isMutation && pathname.startsWith("/api/")) {
    const origin = request.headers.get("origin");
    const host = request.headers.get("host");
    if (origin && host) {
      try {
        const originHost = new URL(origin).host;
        if (originHost !== host) {
          return NextResponse.json(
            { error: "Requisição de origem cruzada bloqueada (CSRF Protection)." },
            { status: 403 }
          );
        }
      } catch {
        return NextResponse.json(
          { error: "Header Origin malformado." },
          { status: 403 }
        );
      }
    }
  }

  // Rotas públicas estáticas e essenciais
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/icons") ||
    pathname.startsWith("/manifest.json") ||
    pathname.startsWith("/favicon.ico") ||
    pathname.startsWith("/privacidade") ||
    pathname === "/login" ||
    pathname === "/cadastro" ||
    pathname.startsWith("/api/auth/login") ||
    pathname.startsWith("/api/auth/cadastro") ||
    pathname.startsWith("/api/auth/logout")
  ) {
    // Se o usuário já estiver logado e tentar acessar /login ou /cadastro, manda pro dashboard
    if (pathname === "/login" || pathname === "/cadastro") {
      const token = request.cookies.get(AUTH_COOKIE_NAME)?.value;
      if (token) {
        try {
          await jwtVerify(token, getSecretKey());
          return NextResponse.redirect(new URL("/", request.url));
        } catch {
          // Token inválido, deixa ir pro login/cadastro
        }
      }
    }
    return NextResponse.next();
  }

  // Rotas protegidas (Dashboard e APIs privadas)
  const token = request.cookies.get(AUTH_COOKIE_NAME)?.value;

  if (!token) {
    if (pathname.startsWith("/api/admin")) {
      return NextResponse.json({ error: "Página não encontrada" }, { status: 404 });
    }
    if (pathname.startsWith("/admin")) {
      return NextResponse.rewrite(new URL("/_not-found", request.url));
    }
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Não autorizado. Faça login." }, { status: 401 });
    }
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("from", pathname);
    return NextResponse.redirect(loginUrl);
  }

  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    const role = (payload as { role?: string }).role;

    // Proteção rigorosa para rotas de Administração: Não-admin recebe 404
    if (pathname.startsWith("/admin") || pathname.startsWith("/api/admin")) {
      if (role !== "ADMIN") {
        if (pathname.startsWith("/api/admin")) {
          return NextResponse.json({ error: "Página não encontrada" }, { status: 404 });
        }
        return NextResponse.rewrite(new URL("/_not-found", request.url));
      }
    }

    return NextResponse.next();
  } catch {
    if (pathname.startsWith("/api/admin")) {
      return NextResponse.json({ error: "Página não encontrada" }, { status: 404 });
    }
    if (pathname.startsWith("/admin")) {
      return NextResponse.rewrite(new URL("/_not-found", request.url));
    }
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Sessão expirada. Faça login novamente." }, { status: 401 });
    }
    const loginUrl = new URL("/login", request.url);
    return NextResponse.redirect(loginUrl);
  }
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    "/((?!_next/static|_next/image|favicon.ico).*)",
  ],
};

