"use client";

import React, { useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { LogIn, BookOpen, Lock, Mail, ArrowRight, ShieldCheck, Sparkles } from "lucide-react";

function LoginForm() {
  const searchParams = useSearchParams();
  const rawFrom = searchParams.get("from") || "/";
  // Prevenção contra Open Redirect: aceita apenas caminhos relativos internos iniciando com / (sem // ou :)
  const from =
    rawFrom.startsWith("/") && !rawFrom.startsWith("//") && !rawFrom.includes(":")
      ? rawFrom
      : "/";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading || demoLoading) return;
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Erro ao entrar na conta");
      }

      // Login bem-sucedido: redirecionamento limpo com novo cookie
      window.location.href = from;
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Erro ao autenticar. Tente novamente.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDemo = async () => {
    if (loading || demoLoading) return;
    setError(null);
    setDemoLoading(true);
    try {
      const res = await fetch("/api/auth/demo", { method: "POST" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Erro ao abrir a demonstração.");
      }
      window.location.href = "/";
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao abrir a demonstração.");
      setDemoLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-canvas text-stone flex flex-col justify-between p-4 sm:p-8">
      {/* Top Header */}
      <div className="max-w-md w-full mx-auto pt-6 sm:pt-12 text-center animate-reveal stagger-1">
        <div className="inline-flex items-center justify-center gap-2.5 px-4 py-2 bg-card border border-stone/15 rounded-full shadow-tactile-sm mb-5">
          <div className="w-8 h-8 rounded-full bg-accent/15 flex items-center justify-center text-accent">
            <BookOpen size={18} />
          </div>
          <span className="font-bold text-stone text-sm tracking-tight">OrganizeEstudo</span>
          <span className="text-[11px] font-semibold uppercase px-2 py-0.5 bg-accent/10 text-accent rounded-full border border-accent/20">
            Clovin Tátil
          </span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-stone mb-2">
          Bem-vindo de volta
        </h1>
        <p className="text-sm text-stone/70">
          Acesse seu Segundo Cérebro de estudos e mantenha sua constância rumo aos 180 dias.
        </p>
      </div>

      {/* Login Card */}
      <div className="max-w-md w-full mx-auto my-6 animate-reveal stagger-2">
        <div className="bg-card border border-stone/15 rounded-2xl p-6 sm:p-8 shadow-tactile hover-lift">
          {error && (
            <div className="mb-5 p-3.5 bg-red-500/10 border border-red-500/25 rounded-xl text-red-800 text-xs sm:text-sm font-medium flex items-center gap-2 animate-item-add">
              <span className="w-1.5 h-1.5 rounded-full bg-red-600 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-stone/80 uppercase tracking-wider mb-1.5">
                E-mail
              </label>
              <div className="relative">
                <Mail
                  size={16}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone/40 pointer-events-none"
                />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="seu@email.com"
                  autoComplete="email"
                  className="w-full pl-10 pr-4 py-2.5 bg-canvas/70 border border-stone/20 rounded-xl text-stone placeholder-stone/40 text-sm focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/15 transition-all"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold text-stone/80 uppercase tracking-wider">
                  Senha
                </label>
              </div>
              <div className="relative">
                <Lock
                  size={16}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone/40 pointer-events-none"
                />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  className="w-full pl-10 pr-4 py-2.5 bg-canvas/70 border border-stone/20 rounded-xl text-stone placeholder-stone/40 text-sm focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/15 transition-all"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || demoLoading}
              className="btn-tactile w-full py-3 text-sm font-bold flex items-center justify-center gap-2 mt-6 cursor-pointer disabled:opacity-50"
            >
              {loading ? (
                <span>Entrando...</span>
              ) : (
                <>
                  <LogIn size={16} />
                  <span>Entrar no OrganizeEstudo</span>
                </>
              )}
            </button>
          </form>

          <button
            type="button"
            onClick={handleDemo}
            disabled={loading || demoLoading}
            className="mt-4 w-full rounded-xl border border-accent/35 bg-accent/10 hover:bg-accent/20 px-3 py-3 text-sm font-bold text-accent flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <Sparkles size={17} className="shrink-0" aria-hidden="true" />
            <span>{demoLoading ? "Abrindo demonstração..." : "Explorar Conta Demo (1 clique · sem cadastro)"}</span>
          </button>

          <div className="mt-6 pt-5 border-t border-stone/10 text-center">
            <p className="text-xs sm:text-sm text-stone/70">
              Ainda não tem uma conta?{" "}
              <Link
                href="/cadastro"
                className="font-bold text-accent hover:underline inline-flex items-center gap-1 ml-1"
              >
                Cadastre-se grátis
                <ArrowRight size={13} />
              </Link>
            </p>
          </div>
        </div>
      </div>

      {/* Footer / Privacy & Termos */}
      <div className="max-w-md w-full mx-auto pb-4 text-center">
        <div className="flex flex-wrap items-center justify-center gap-3 text-xs text-stone/60">
          <Link href="/termos" className="hover:text-accent hover:underline">
            Termos de Uso
          </Link>
          <span>•</span>
          <Link href="/privacidade" className="hover:text-accent hover:underline flex items-center gap-1">
            <ShieldCheck size={13} />
            Privacidade & LGPD
          </Link>
          <span>•</span>
          <span>Sincronização Nuvem</span>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-canvas flex items-center justify-center">
          <div className="w-8 h-8 border-3 border-accent border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
