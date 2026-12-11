import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { jwtVerify, type JWTVerifyResult } from "jose";
import { DEMO_READ_ONLY_MESSAGE } from "./lib/demo-session";

const AUTH_COOKIE_NAME = "auth-token";

function getSecretKey() {
  const secret = process.env.AUTH_SECRET;
  const isBuildPhase =
    process.env.NEXT_PHASE === "phase-production-build" ||
    process.env.npm_lifecycle_event === "build";

  if (!secret || secret.length < 32) {
    if (process.env.NODE_ENV === "production" && !isBuildPhase) {
      throw new Error(
        "FATAL DE SEGURANÇA: AUTH_SECRET deve ser fornecido via variável de ambiente com no mínimo 32 caracteres em runtime de produção."
      );
    }
    return new TextEncoder().encode("chave-secreta-local-dev-organize-estudo-32-chars-ok");
  }
  return new TextEncoder().encode(secret);
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // 1. Geração de CSP compatível com Next.js (SSG, Turbopack e Serverless)
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const cspHeader = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com data:",
    "img-src 'self' data: https: blob:",
    "connect-src 'self' https: ws: wss:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");

  // Clona os headers da requisição para injetar x-nonce (consumido pelo Next.js App Router)
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", cspHeader);

  // 2. Proteção CSRF Robusta (Origin vs Host / x-forwarded-host / canonical APP_URL)
  const method = request.method.toUpperCase();
  const isMutation = ["POST", "PUT", "DELETE", "PATCH"].includes(method);
  const token = request.cookies.get(AUTH_COOKIE_NAME)?.value;

  if (isMutation && pathname.startsWith("/api/")) {
    const origin = request.headers.get("origin");
    const host = request.headers.get("host");
    const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
    const secFetchSite = request.headers.get("sec-fetch-site");

    // Monta o conjunto de hosts autorizados
    const allowedHosts = new Set<string>();
    if (host) allowedHosts.add(host.toLowerCase());
    if (forwardedHost) allowedHosts.add(forwardedHost.toLowerCase());

    const canonicalAppUrl = process.env.APP_URL || process.env.NEXT_PUBLIC_APP_URL;
    if (canonicalAppUrl) {
      try {
        allowedHosts.add(new URL(canonicalAppUrl).host.toLowerCase());
      } catch {}
    }

    if (origin) {
      try {
        const originHost = new URL(origin).host.toLowerCase();
        if (!allowedHosts.has(originHost)) {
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
    } else {
      // Requisição de mutação sem Origin (ex: navegação de form / submissão externa):
      // Se sec-fetch-site estiver presente e for 'cross-site', bloqueia sumariamente!
      if (secFetchSite && secFetchSite !== "same-origin" && secFetchSite !== "none") {
        return NextResponse.json(
          { error: "Requisição cross-site bloqueada (CSRF Protection)." },
          { status: 403 }
        );
      }
    }
  }

  // 3. Helper para aplicar CSP na resposta
  const createResponse = (res: NextResponse) => {
    res.headers.set("Content-Security-Policy", cspHeader);
    res.headers.set("x-nonce", nonce);
    return res;
  };

  const isDemoLogin = pathname === "/api/auth/demo";
  const isLogout = pathname === "/api/auth/logout";
  const isAdminRoute = pathname.startsWith("/admin") || pathname.startsWith("/api/admin");

  // 4. Rotas públicas estáticas e essenciais
  const isAuthPage = pathname === "/login" || pathname === "/cadastro";
  const isPublicRoute =
    pathname.startsWith("/_next") ||
    pathname.startsWith("/icons") ||
    pathname === "/icon.svg" ||
    pathname === "/icon-192.png" ||
    pathname === "/icon-512.png" ||
    pathname === "/apple-touch-icon.png" ||
    pathname.startsWith("/manifest.json") ||
    pathname.startsWith("/favicon.ico") ||
    pathname.startsWith("/privacidade") ||
    pathname.startsWith("/termos") ||
    isAuthPage ||
    pathname === "/ranking" ||
    pathname.startsWith("/api/ranking/public") ||
    pathname.startsWith("/api/auth/login") ||
    pathname.startsWith("/api/auth/cadastro") ||
    pathname.startsWith("/api/auth/demo") ||
    pathname.startsWith("/api/auth/logout") ||
    pathname.startsWith("/api/auth/forgot-password") ||
    pathname.startsWith("/api/auth/reset-password");

  const isReadOnlyMutation = isMutation && pathname.startsWith("/api/") && !isLogout && !isDemoLogin;
  let session: JWTVerifyResult | null = null;
  if (token && (!isPublicRoute || isAuthPage || isReadOnlyMutation)) {
    try {
      session = await jwtVerify(token, getSecretKey());
    } catch {
      // O tratamento de token inválido depende de a rota ser pública ou protegida.
    }
  }

  if (session?.payload.isDemo === true) {
    if (isAdminRoute) {
      return createResponse(NextResponse.json({ error: "Página não encontrada" }, { status: 404 }));
    }
    if (isReadOnlyMutation) {
      return createResponse(NextResponse.json(
        { error: DEMO_READ_ONLY_MESSAGE, isDemo: true },
        { status: 403 }
      ));
    }
  }

  if (isPublicRoute) {
    // Se o usuário já estiver logado e tentar acessar /login ou /cadastro, manda pro dashboard
    if (isAuthPage && session) {
      return createResponse(NextResponse.redirect(new URL("/", request.url)));
    }
    return createResponse(
      NextResponse.next({
        request: { headers: requestHeaders },
      })
    );
  }

  // 5. Rotas protegidas (Dashboard e APIs privadas)
  if (!token) {
    if (pathname.startsWith("/api/admin")) {
      return createResponse(NextResponse.json({ error: "Página não encontrada" }, { status: 404 }));
    }
    if (pathname.startsWith("/admin")) {
      return createResponse(NextResponse.rewrite(new URL("/_not-found", request.url)));
    }
    if (pathname.startsWith("/api/")) {
      return createResponse(NextResponse.json({ error: "Não autorizado. Faça login." }, { status: 401 }));
    }
    const loginUrl = new URL("/login", request.url);
    // Prevenção contra open-redirect: apenas caminhos relativos
    const safeFrom = pathname.startsWith("/") && !pathname.startsWith("//") ? pathname : "/";
    loginUrl.searchParams.set("from", safeFrom);
    return createResponse(NextResponse.redirect(loginUrl));
  }

  if (session) {
    const role = session.payload.role;

    // Proteção rigorosa para rotas de Administração: Não-admin recebe 404
    if (pathname.startsWith("/admin") || pathname.startsWith("/api/admin")) {
      if (role !== "ADMIN") {
        if (pathname.startsWith("/api/admin")) {
          return createResponse(NextResponse.json({ error: "Página não encontrada" }, { status: 404 }));
        }
        return createResponse(NextResponse.rewrite(new URL("/_not-found", request.url)));
      }
    }

    return createResponse(
      NextResponse.next({
        request: { headers: requestHeaders },
      })
    );
  } else {
    if (pathname.startsWith("/api/admin")) {
      return createResponse(NextResponse.json({ error: "Página não encontrada" }, { status: 404 }));
    }
    if (pathname.startsWith("/admin")) {
      return createResponse(NextResponse.rewrite(new URL("/_not-found", request.url)));
    }
    if (pathname.startsWith("/api/")) {
      return createResponse(NextResponse.json({ error: "Sessão expirada. Faça login novamente." }, { status: 401 }));
    }
    const loginUrl = new URL("/login", request.url);
    return createResponse(NextResponse.redirect(loginUrl));
  }
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for static files:
     */
    "/((?!_next/static|_next/image|favicon.ico|icon.svg|icon-192.png|icon-512.png|apple-touch-icon.png|manifest.json).*)",
  ],
};
