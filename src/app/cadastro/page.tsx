"use client";

import React, { useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { UserPlus, BookOpen, Lock, Mail, User, Sparkles, ShieldCheck, CheckCircle2, Trophy } from "lucide-react";

function CadastroForm() {
  const searchParams = useSearchParams();
  const refParam = searchParams?.get("ref") || "";

  const [name, setName] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [startTemplate, setStartTemplate] = useState<"standard" | "empty">("standard");
  const [showInRanking, setShowInRanking] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!acceptedTerms) {
      setError("Você deve ler e aceitar os Termos de Uso e a Política de Privacidade para criar sua conta.");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/auth/cadastro", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          displayName: displayName || name.split(" ")[0],
          email,
          password,
          startTemplate,
          showInRanking,
          ref: refParam || undefined,
          acceptedTerms: true,
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "America/Sao_Paulo",
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Erro ao criar conta");
      }

      // Cadastro bem-sucedido: vai para o dashboard principal com sessão fresca
      window.location.href = "/";
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Erro ao criar conta. Tente novamente.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-canvas text-stone flex flex-col justify-between p-4 sm:p-8">
      {/* Top Header */}
      <div className="max-w-lg w-full mx-auto pt-4 sm:pt-8 text-center animate-reveal stagger-1">
        <div className="inline-flex items-center justify-center gap-2 px-3.5 py-1.5 bg-card border border-stone/15 rounded-full shadow-tactile-sm mb-4">
          <div className="w-7 h-7 rounded-full bg-accent/15 flex items-center justify-center text-accent">
            <BookOpen size={16} />
          </div>
          <span className="font-bold text-stone text-xs tracking-tight">OrganizeEstudo Nuvem</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-stone mb-2">
          Crie sua conta de estudos
        </h1>
        <p className="text-xs sm:text-sm text-stone/70">
          Sincronize seu progresso em tempo real entre celular e computador.
        </p>
      </div>

      {/* Signup Form */}
      <div className="max-w-lg w-full mx-auto my-6 animate-reveal stagger-2">
        <div className="bg-card border border-stone/15 rounded-2xl p-6 sm:p-8 shadow-tactile hover-lift">
          {error && (
            <div className="mb-5 p-3.5 bg-red-500/10 border border-red-500/25 rounded-xl text-red-800 text-xs sm:text-sm font-medium flex items-center gap-2 animate-item-add">
              <span className="w-1.5 h-1.5 rounded-full bg-red-600 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-stone/80 uppercase tracking-wider mb-1.5">
                  Nome Completo
                </label>
                <div className="relative">
                  <User
                    size={16}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone/40 pointer-events-none"
                  />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (!displayName) setDisplayName(e.target.value.split(" ")[0]);
                    }}
                    placeholder="David Silva"
                    className="w-full pl-10 pr-4 py-2.5 bg-canvas/70 border border-stone/20 rounded-xl text-stone placeholder-stone/40 text-sm focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/15 transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone/80 uppercase tracking-wider mb-1.5">
                  Apelido Público
                </label>
                <input
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Ex: David Dev"
                  className="w-full px-4 py-2.5 bg-canvas/70 border border-stone/20 rounded-xl text-stone placeholder-stone/40 text-sm focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/15 transition-all"
                />
              </div>
            </div>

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
              <label className="block text-xs font-semibold text-stone/80 uppercase tracking-wider mb-1.5">
                Senha (mínimo 8 caracteres)
              </label>
              <div className="relative">
                <Lock
                  size={16}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone/40 pointer-events-none"
                />
                <input
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  autoComplete="new-password"
                  className="w-full pl-10 pr-4 py-2.5 bg-canvas/70 border border-stone/20 rounded-xl text-stone placeholder-stone/40 text-sm focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/15 transition-all"
                />
              </div>
            </div>

            {/* Template Selection */}
            <div className="pt-2">
              <label className="block text-xs font-semibold text-stone/80 uppercase tracking-wider mb-2">
                Como deseja iniciar sua trilha?
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setStartTemplate("standard")}
                  className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer hover-lift press ${
                    startTemplate === "standard"
                      ? "bg-accent/10 border-accent text-stone shadow-tactile-sm"
                      : "bg-canvas/50 border-stone/15 text-stone/80 hover:border-stone/30"
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-xs flex items-center gap-1.5 text-accent">
                      <Sparkles size={14} />
                      Trilha Padrão (Recomendado)
                    </span>
                    {startTemplate === "standard" && (
                      <CheckCircle2 size={16} className="text-accent" />
                    )}
                  </div>
                  <p className="text-[11px] text-stone/70 leading-relaxed">
                    6 meses estruturados (JS, TypeScript, Docker, Next.js, Spring Boot e Vagas).
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setStartTemplate("empty")}
                  className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer hover-lift press ${
                    startTemplate === "empty"
                      ? "bg-accent/10 border-accent text-stone shadow-tactile-sm"
                      : "bg-canvas/50 border-stone/15 text-stone/80 hover:border-stone/30"
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-xs">Começar do Zero</span>
                    {startTemplate === "empty" && (
                      <CheckCircle2 size={16} className="text-accent" />
                    )}
                  </div>
                  <p className="text-[11px] text-stone/70 leading-relaxed">
                    Trilha em branco para você montar suas próprias matérias e módulos.
                  </p>
                </button>
              </div>
            </div>

            {/* Opt-in do Ranking Comunitário */}
            <div className="p-3.5 rounded-2xl bg-canvas/70 border border-stone/20 space-y-2">
              <label className="flex items-start gap-2.5 cursor-pointer text-xs text-stone/90 leading-relaxed select-none">
                <input
                  type="checkbox"
                  checked={showInRanking}
                  onChange={(e) => setShowInRanking(e.target.checked)}
                  className="w-4 h-4 mt-0.5 rounded text-accent cursor-pointer accent-[#C85A17] shrink-0"
                />
                <div>
                  <span className="font-bold text-stone block flex items-center gap-1.5">
                    <Trophy size={13} className="text-accent" />
                    Quer aparecer no ranking da comunidade Clovin DEV?
                  </span>
                  <span className="text-[11px] text-stone/70 block mt-0.5">
                    Apenas seu apelido público e horas semanais de estudo ficam visíveis. Seu e-mail nunca é exibido e você pode sair a qualquer momento nas Configurações.
                  </span>
                </div>
              </label>
            </div>

            {/* Checkbox Obrigatório de Termos e Privacidade */}
            <div className="pt-2">
              <label className="flex items-start gap-2.5 cursor-pointer text-xs text-stone/90 leading-relaxed select-none">
                <input
                  type="checkbox"
                  required
                  checked={acceptedTerms}
                  onChange={(e) => setAcceptedTerms(e.target.checked)}
                  className="w-4 h-4 mt-0.5 rounded text-accent cursor-pointer accent-[#C85A17] shrink-0"
                />
                <span>
                  Li e aceito os{" "}
                  <Link
                    href="/termos"
                    target="_blank"
                    className="font-bold text-accent hover:underline"
                  >
                    Termos de Uso
                  </Link>{" "}
                  e a{" "}
                  <Link
                    href="/privacidade"
                    target="_blank"
                    className="font-bold text-accent hover:underline"
                  >
                    Política de Privacidade
                  </Link>.
                </span>
              </label>
            </div>

            <button
              type="submit"
              disabled={loading || !acceptedTerms}
              className="btn-tactile w-full py-3 text-sm font-bold flex items-center justify-center gap-2 mt-6 cursor-pointer disabled:opacity-50"
            >
              {loading ? (
                <span>Criando conta...</span>
              ) : (
                <>
                  <UserPlus size={16} />
                  <span>Criar Minha Conta Grátis</span>
                </>
              )}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-stone/10 text-center">
            <p className="text-xs sm:text-sm text-stone/70">
              Já possui uma conta?{" "}
              <Link href="/login" className="font-bold text-accent hover:underline ml-1">
                Fazer login
              </Link>
            </p>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="max-w-lg w-full mx-auto pb-4 text-center">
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
          <span>Zero Venda de Dados</span>
        </div>
      </div>
    </div>
  );
}

export default function CadastroPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-canvas flex items-center justify-center text-stone">Carregando formulário...</div>}>
      <CadastroForm />
    </Suspense>
  );
}

