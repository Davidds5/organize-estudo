import Link from "next/link";
import { Metadata } from "next";
import { Trophy, Flame, Shield, ArrowRight, Award, Sparkles } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { calculateUserRankingMetrics } from "@/lib/fairRanking";
import { getAuthToken, verifySessionToken } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const revalidate = 60; // Cache de 60 segundos conforme solicitado

export const metadata: Metadata = {
  title: "Classificação Semanal dos Alunos • Clovin DEV",
  description: "Ranking público de dedicação e horas de estudo focado da comunidade Clovin DEV no OrganizeEstudo.",
  robots: {
    index: false,
    follow: true,
  },
};

async function getPublicRanking() {
  const token = await getAuthToken();
  if (token && (await verifySessionToken(token))?.isDemo) return [];

  try {
    const users = await prisma.user.findMany({
      where: {
        showInRanking: true,
        status: "ACTIVE",
      },
      select: {
        displayName: true,
        avatarUrl: true,
        studyRecords: {
          select: {
            date: true,
            hours: true,
            source: true,
            notes: true,
            topics: true,
          },
          orderBy: {
            date: "desc",
          },
        },
      },
    });

    const now = new Date();

    const ranked = users.map((u, idx) => {
      const metrics = calculateUserRankingMetrics(u.studyRecords, now);
      return {
        key: `student-${idx + 1}`,
        displayName: u.displayName,
        avatarUrl: u.avatarUrl,
        hoursThisWeek: metrics.hoursThisWeek,
        hoursTotal: metrics.hoursTotal,
        streakDays: metrics.streakDays,
        daysThisWeek: metrics.daysThisWeek,
      };
    });

    ranked.sort((a, b) => {
      if (b.daysThisWeek !== a.daysThisWeek) {
        return b.daysThisWeek - a.daysThisWeek;
      }
      if (b.hoursThisWeek !== a.hoursThisWeek) {
        return b.hoursThisWeek - a.hoursThisWeek;
      }
      return b.hoursTotal - a.hoursTotal;
    });

    return ranked;
  } catch (err) {
    console.error("Erro ao carregar ranking público:", err);
    return [];
  }
}

export default async function PublicRankingPage() {
  const leaderboard = await getPublicRanking();
  const top1 = leaderboard[0];
  const top2 = leaderboard[1];
  const top3 = leaderboard[2];

  return (
    <div className="min-h-screen bg-canvas text-coffee flex flex-col justify-between selection:bg-terracotta/20 selection:text-terracotta">
      {/* Top Navbar */}
      <header className="border-b border-surface-border bg-card/80 backdrop-blur-md sticky top-0 z-20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="w-9 h-9 rounded-xl bg-terracotta text-white flex items-center justify-center font-bold text-lg shadow-sm group-hover:scale-105 transition-transform">
              OE
            </div>
            <div>
              <span className="font-extrabold text-coffee text-base tracking-tight block leading-tight">
                OrganizeEstudo
              </span>
              <span className="text-[10px] text-coffee-muted block font-medium">
                Comunidade Clovin DEV
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/login"
              className="text-xs font-bold text-coffee-muted hover:text-coffee px-3 py-1.5 rounded-lg transition-colors"
            >
              Entrar
            </Link>
            <Link
              href="/cadastro?ref=ranking"
              className="btn-tactile px-3.5 sm:px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm"
            >
              <span>Cadastre-se</span>
              <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12 flex-1 w-full space-y-8">
        {/* Hero Section */}
        <div className="text-center space-y-3 max-w-2xl mx-auto animate-reveal stagger-1">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 text-amber-800 border border-amber-500/20 text-xs font-bold">
            <Trophy size={14} className="text-amber-600" />
            Classificação Oficial da Semana
          </div>
          <h1 className="text-2xl sm:text-4xl font-extrabold text-coffee tracking-tight">
            Quem está na liderança dos estudos?
          </h1>
          <p className="text-xs sm:text-sm text-coffee-muted leading-relaxed">
            Acompanhe em tempo real a dedicação e o foco dos alunos da turma Clovin DEV na jornada dos 180 dias.
          </p>
        </div>

        {/* Banner Regras do Ranking Justo */}
        <div className="bg-canvas/60 border border-surface-border rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-coffee-muted hover-lift animate-reveal stagger-2">
          <div className="flex items-start gap-3">
            <Shield className="w-5 h-5 text-terracotta shrink-0 mt-0.5" />
            <div>
              <strong className="text-coffee font-bold block mb-0.5">
                Regras do Ranking Justo & Anti-Fraude
              </strong>
              <span>
                Horas pelo Pomodoro contam 100%. Horas manuais (&ldquo;Lançar Horas&rdquo;) contam 100% no seu painel pessoal, mas valem no máximo 2h por dia no ranking público da comunidade para manter a disputa justa. Teto diário de 12h. Apenas apelidos públicos de alunos voluntários (opt-in).
              </span>
            </div>
          </div>
          <Link
            href="/privacidade#ranking"
            className="text-terracotta font-bold text-xs hover:underline whitespace-nowrap shrink-0"
          >
            Saiba mais →
          </Link>
        </div>

        {/* Pódio (Top 3) */}
        {leaderboard.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 items-end pt-2">
            {/* 2º Lugar */}
            {top2 ? (
              <div className="bg-card p-4 sm:p-5 rounded-3xl border border-surface-border text-center flex flex-col justify-between order-2 sm:order-1 shadow-xs hover-lift animate-reveal stagger-4">
                <div>
                  <span className="text-3xl sm:text-4xl">🥈</span>
                  <span className="text-[10px] font-extrabold text-coffee-muted block uppercase tracking-wider mt-1">
                    2º Lugar
                  </span>
                  <h3 className="text-base font-extrabold text-coffee truncate mt-0.5">
                    {top2.displayName}
                  </h3>
                  <div className="flex items-center justify-center gap-1 mt-1 text-[11px] font-bold text-amber-800 bg-amber-500/10 px-2 py-0.5 rounded-full inline-flex">
                    <Flame size={12} className="text-amber-600" />
                    <span>{top2.streakDays} dias seguidos</span>
                  </div>
                </div>
                <div className="mt-4 pt-3 border-t border-surface-border">
                  <span className="text-xl sm:text-2xl font-black font-mono text-coffee tabular-nums">
                    {top2.hoursThisWeek}h
                  </span>
                  <span className="text-[10px] text-coffee-muted block">
                    nesta semana ({top2.hoursTotal}h no total)
                  </span>
                </div>
              </div>
            ) : (
              <div className="order-2 sm:order-1" />
            )}

            {/* 1º Lugar */}
            {top1 && (
              <div className="bg-terracotta/10 border-2 border-terracotta p-5 sm:p-6 rounded-3xl text-center flex flex-col justify-between order-1 sm:order-2 shadow-sm scale-102 sm:scale-105 hover-lift animate-reveal stagger-3">
                <div>
                  <span className="text-4xl sm:text-5xl">👑</span>
                  <span className="text-[11px] font-black text-terracotta block uppercase tracking-wider mt-1">
                    Líder da Semana
                  </span>
                  <h3 className="text-lg sm:text-xl font-black text-coffee truncate mt-0.5">
                    {top1.displayName}
                  </h3>
                  <div className="flex items-center justify-center gap-1.5 mt-1.5 text-xs font-bold text-emerald-800 bg-emerald-100 px-2.5 py-0.5 rounded-full inline-flex">
                    <Flame size={13} className="text-emerald-700" />
                    <span>{top1.streakDays} dias de sequência</span>
                  </div>
                </div>
                <div className="mt-4 pt-3 border-t border-terracotta/30">
                  <span className="text-2xl sm:text-3xl font-black font-mono text-terracotta tabular-nums">
                    {top1.hoursThisWeek}h
                  </span>
                  <span className="text-xs text-coffee-muted block font-medium">
                    nesta semana ({top1.hoursTotal}h no total)
                  </span>
                </div>
              </div>
            )}

            {/* 3º Lugar */}
            {top3 ? (
              <div className="bg-card p-4 sm:p-5 rounded-3xl border border-surface-border text-center flex flex-col justify-between order-3 sm:order-3 shadow-xs hover-lift animate-reveal stagger-5">
                <div>
                  <span className="text-3xl sm:text-4xl">🥉</span>
                  <span className="text-[10px] font-extrabold text-coffee-muted block uppercase tracking-wider mt-1">
                    3º Lugar
                  </span>
                  <h3 className="text-base font-extrabold text-coffee truncate mt-0.5">
                    {top3.displayName}
                  </h3>
                  <div className="flex items-center justify-center gap-1 mt-1 text-[11px] font-bold text-stone/80 bg-surface-border/50 px-2 py-0.5 rounded-full inline-flex">
                    <Flame size={12} className="text-amber-600" />
                    <span>{top3.streakDays} dias seguidos</span>
                  </div>
                </div>
                <div className="mt-4 pt-3 border-t border-surface-border">
                  <span className="text-xl sm:text-2xl font-black font-mono text-coffee tabular-nums">
                    {top3.hoursThisWeek}h
                  </span>
                  <span className="text-[10px] text-coffee-muted block">
                    nesta semana ({top3.hoursTotal}h no total)
                  </span>
                </div>
              </div>
            ) : (
              <div className="order-3" />
            )}
          </div>
        )}

        {/* Tabela de Classificação Completa */}
        <div className="bg-card rounded-3xl border border-surface-border p-5 sm:p-6 shadow-xs space-y-4 hover-lift animate-reveal stagger-6">
          <div className="flex items-center justify-between border-b border-surface-border pb-3">
            <h2 className="text-base sm:text-lg font-bold text-coffee flex items-center gap-2">
              <Award className="w-5 h-5 text-terracotta" />
              Tabela de Alunos Participantes
            </h2>
            <span className="text-xs font-mono font-bold text-coffee-muted">
              {leaderboard.length} aluno(s) participando
            </span>
          </div>

          {leaderboard.length === 0 ? (
            <div className="py-12 px-4 text-center space-y-3 bg-canvas/40 rounded-2xl border border-dashed border-surface-border">
              <div className="w-12 h-12 rounded-2xl bg-amber-500/10 text-amber-700 flex items-center justify-center mx-auto text-2xl">
                🏆
              </div>
              <h3 className="text-base font-bold text-coffee">
                Nenhum participante no ranking público ainda
              </h3>
              <p className="text-xs text-coffee-muted max-w-md mx-auto leading-relaxed">
                Seja o primeiro a se cadastrar e registrar blocos de foco no OrganizeEstudo!
              </p>
              <Link
                href="/cadastro?ref=ranking"
                className="btn-tactile px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-2 mt-2"
              >
                Criar Minha Conta Grátis
              </Link>
            </div>
          ) : (
            <div className="space-y-2">
              {leaderboard.map((student, idx) => (
                <div
                  key={student.key}
                  className="flex items-center justify-between p-3 sm:p-3.5 rounded-2xl bg-canvas hover:bg-canvas/80 border border-surface-border transition-all gap-3 hover-lift press cursor-pointer"
                >
                  <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                    <span className="w-7 sm:w-8 text-center font-mono font-extrabold text-sm sm:text-base text-coffee-muted">
                      {idx === 0 ? "👑" : idx === 1 ? "🥈" : idx === 2 ? "🥉" : `#${idx + 1}`}
                    </span>

                    <div className="w-9 h-9 rounded-xl bg-surface-border text-coffee font-bold flex items-center justify-center text-xs shrink-0">
                      {student.displayName.slice(0, 2).toUpperCase()}
                    </div>

                    <div className="min-w-0">
                      <span className="font-bold text-sm text-coffee truncate block">
                        {student.displayName}
                      </span>
                      <span className="text-[11px] text-coffee-muted flex items-center gap-1.5">
                        <span>{student.daysThisWeek} dias com estudo</span>
                        <span>•</span>
                        <span className="flex items-center gap-0.5 text-amber-800 font-semibold">
                          <Flame size={11} className="text-amber-600" />
                          {student.streakDays}d seguidos
                        </span>
                      </span>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="text-sm sm:text-base font-mono font-black text-coffee tabular-nums block">
                      {student.hoursThisWeek}h
                    </span>
                    <span className="text-[10px] text-coffee-muted block">
                      na semana ({student.hoursTotal}h total)
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* CTA Section */}
        <div className="bg-gradient-to-br from-terracotta/10 via-card to-canvas p-6 sm:p-10 rounded-3xl border border-terracotta/20 text-center space-y-4">
          <Sparkles className="w-8 h-8 text-terracotta mx-auto" />
          <h2 className="text-xl sm:text-2xl font-black text-coffee">
            Quer disputar o pódio com a turma Clovin DEV?
          </h2>
          <p className="text-xs sm:text-sm text-coffee-muted max-w-lg mx-auto leading-relaxed">
            Crie sua conta gratuita em 1 minuto, ative a opção de ranking e comece a cronometrar suas horas de estudo focado com o Pomodoro integrado.
          </p>
          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              href="/cadastro?ref=ranking"
              className="btn-tactile px-6 py-3 rounded-2xl text-sm font-bold flex items-center justify-center gap-2 w-full sm:w-auto shadow-md"
            >
              <span>Cadastre-se e entre na disputa</span>
              <ArrowRight size={16} />
            </Link>
            <Link
              href="/privacidade#ranking"
              className="btn-secondary-tactile px-5 py-3 rounded-2xl text-xs font-bold text-coffee-muted hover:text-coffee w-full sm:w-auto"
            >
              Como funciona o ranking público
            </Link>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-surface-border py-6 text-center text-xs text-coffee-muted space-y-2">
        <p>© 2026 OrganizeEstudo • Desenvolvido para a Comunidade Clovin DEV</p>
        <div className="flex items-center justify-center gap-3 text-xs">
          <Link href="/termos" className="hover:text-coffee hover:underline">
            Termos de Uso
          </Link>
          <span>•</span>
          <Link href="/privacidade" className="hover:text-coffee hover:underline">
            Política de Privacidade & LGPD
          </Link>
        </div>
      </footer>
    </div>
  );
}
