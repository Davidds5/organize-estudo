'use client';

import React, { useState } from 'react';
import { StudyDayRecord, LeaderboardUser } from '@/types';
import {
  Trophy,
  Flame,
  UserPlus,
  Copy,
  Check,
  X,
  Sparkles,
  BarChart3,
  Shield,
  ExternalLink,
} from 'lucide-react';
import Link from 'next/link';
import { GraficoDistribuicaoHoras } from './GraficoDistribuicaoHoras';
import { AnimatedCounter } from './AnimatedCounter';

interface GraficosEstudoProps {
  history: StudyDayRecord[];
  leaderboard: LeaderboardUser[];
  workTargetHours?: number;
  offTargetHours?: number;
  baseDays?: number;
  totalCompletedDays?: number;
  onStartPomodoro?: () => void;
}

export function GraficosEstudo({
  history,
  leaderboard,
  workTargetHours = 2.0,
  offTargetHours = 4.0,
  baseDays = 0,
  totalCompletedDays,
  onStartPomodoro,
}: GraficosEstudoProps) {
  const [subTab, setSubTab] = useState<'geral' | 'graficos' | 'ranking'>('geral');
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isOptInBannerDismissed, setIsOptInBannerDismissed] = useState(() => {
    if (typeof window !== 'undefined') {
      return sessionStorage.getItem('dismiss_ranking_optin_banner') === 'true';
    }
    return false;
  });
  const [isOptingIn, setIsOptingIn] = useState(false);
  const currentUserInLeaderboard = leaderboard.some((u) => u.isCurrentUser);

  const handleOptIn = async () => {
    setIsOptingIn(true);
    try {
      const res = await fetch('/api/user/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ showInRanking: true }),
      });
      if (res.ok) {
        setIsOptInBannerDismissed(true);
        window.location.reload();
      }
    } catch {
      // Ignora erro de rede
    } finally {
      setIsOptingIn(false);
    }
  };

  const handleDismissBanner = () => {
    setIsOptInBannerDismissed(true);
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('dismiss_ranking_optin_banner', 'true');
    }
  };

  // 1. Total de horas acumuladas
  const totalHours = React.useMemo(() => {
    const sum = history.reduce((acc, r) => acc + (r.hours || 0), 0);
    return Number(sum.toFixed(1));
  }, [history]);

  // 2. Dias com estudo registrado
  const daysStudiedCount = React.useMemo(() => {
    const datesWithHours = new Set(
      history.filter((r) => (r.hours || 0) > 0 && r.date).map((r) => r.date)
    );
    return datesWithHours.size;
  }, [history]);

  // 3. Horas nesta semana (segunda-feira até hoje)
  const hoursThisWeek = React.useMemo(() => {
    const now = new Date();
    const dayOfWeek = now.getDay();
    const distanceToMonday = (dayOfWeek + 6) % 7;
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - distanceToMonday);
    const startStr = startOfWeek.toISOString().slice(0, 10);
    const todayStr = now.toISOString().slice(0, 10);

    const sum = history
      .filter((r) => r.date && r.date >= startStr && r.date <= todayStr)
      .reduce((acc, r) => acc + (r.hours || 0), 0);
    return Number(sum.toFixed(1));
  }, [history]);

  // Mini gráfico dos últimos 7 dias para a aba Visão Geral
  const last7DaysMini = React.useMemo(() => {
    const today = new Date();
    const dayInitials = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
    const items = [];
    const historyMap = new Map<string, number>();

    for (const r of history) {
      if (r.date) {
        historyMap.set(r.date, (historyMap.get(r.date) || 0) + (r.hours || 0));
      }
    }

    let maxH = workTargetHours || 2.0;
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      const dateStr = `${yyyy}-${mm}-${dd}`;
      const hours = Number((historyMap.get(dateStr) || 0).toFixed(1));
      if (hours > maxH) maxH = hours;

      items.push({
        dateStr,
        dayNumber: dd,
        initial: dayInitials[d.getDay()],
        hours,
        isToday: i === 0,
      });
    }

    return { items, maxH };
  }, [history, workTargetHours]);

  // Ordenação do Leaderboard por horas desta semana
  const sortedLeaderboard = [...leaderboard].sort(
    (a, b) => b.hoursThisWeek - a.hoursThisWeek || b.hoursTotal - a.hoursTotal
  );

  const handleCopyLink = () => {
    const inviteUrl = typeof window !== 'undefined'
      ? `${window.location.origin}/cadastro`
      : 'https://organize-estudo.vercel.app/cadastro';
    navigator.clipboard.writeText(inviteUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="space-y-6">
      {/* Sub-abas de Navegação em Progresso (Clovin Tátil) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-surface-border/80 pb-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-coffee tracking-tight">
            Progresso & Métricas
          </h1>
          <p className="text-xs text-coffee-muted">
            Distribuição de horas de estudo e classificação na turma Clovin DEV.
          </p>
        </div>

        <div className="flex items-center bg-[#F7F3EE] p-1 rounded-2xl border border-coffee/10 gap-1 text-xs font-bold self-start sm:self-auto overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => setSubTab('geral')}
            className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer whitespace-nowrap ${
              subTab === 'geral' ? 'btn-tactile text-white' : 'btn-secondary-tactile text-coffee'
            }`}
          >
            Visão Geral
          </button>
          <button
            type="button"
            onClick={() => setSubTab('graficos')}
            className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer whitespace-nowrap ${
              subTab === 'graficos' ? 'btn-tactile text-white' : 'btn-secondary-tactile text-coffee'
            }`}
          >
            Gráficos
          </button>
          <button
            type="button"
            onClick={() => setSubTab('ranking')}
            className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer whitespace-nowrap ${
              subTab === 'ranking' ? 'btn-tactile text-white' : 'btn-secondary-tactile text-coffee'
            }`}
          >
            Ranking da Comunidade
          </button>
        </div>
      </div>

      {/* =========================================================================
          SEÇÃO 1: VISÃO GERAL (RITMO RECENTE)
          ========================================================================= */}
      {subTab === 'geral' && (
        <section className="space-y-4 animate-in fade-in">
          {/* Se não houver estudos nos últimos 7 dias: substitui tudo por frase útil + botão */}
          {!last7DaysMini.items.some((d) => d.hours > 0) ? (
            <div className="bg-[#FAF7F2] rounded-3xl p-6 sm:p-8 border border-[#E8E1D7] text-center space-y-3 shadow-xs relative overflow-hidden transition-all">
              {/* Decoração sutil de calor de linho/terracota no canto */}
              <div className="absolute top-0 right-0 w-44 h-44 bg-gradient-to-bl from-[#C85A17]/[0.055] via-[#C85A17]/[0.02] to-transparent rounded-bl-full pointer-events-none" />
              <div className="absolute bottom-0 left-0 w-28 h-28 bg-gradient-to-tr from-[#A25265]/[0.02] to-transparent rounded-tr-full pointer-events-none" />
              <p className="text-xs sm:text-sm font-medium text-coffee">
                Sem estudos nos últimos 7 dias. Comece com um Pomodoro de 30 min.
              </p>
              {onStartPomodoro && (
                <button
                  type="button"
                  onClick={onStartPomodoro}
                  className="btn-tactile px-5 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-2 cursor-pointer shadow-xs"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Iniciar Pomodoro de 30 min</span>
                </button>
              )}
            </div>
          ) : (
            <>
              {/* Grid de 3 Colunas: Rótulos em Caixa Mista, Números Pequenos de Apoio */}
              <div className="grid grid-cols-3 gap-2 sm:gap-3">
                <div className="bg-[#FAF7F2] p-3 sm:p-4 rounded-2xl border border-[#E8E1D7] text-center shadow-xs relative overflow-hidden transition-all hover-lift press animate-reveal stagger-1">
                  <div className="absolute top-0 right-0 w-20 h-20 bg-gradient-to-bl from-[#C85A17]/[0.035] to-transparent rounded-bl-full pointer-events-none" />
                  <span className="text-xs text-coffee-muted font-medium block">
                    Total de horas
                  </span>
                  <span className="text-lg sm:text-xl font-bold font-mono text-coffee tabular-nums mt-0.5 block">
                    <AnimatedCounter value={totalHours} decimals={1} suffix="h" />
                  </span>
                </div>

                <div className="bg-[#FAF7F2] p-3 sm:p-4 rounded-2xl border border-[#E8E1D7] text-center shadow-xs relative overflow-hidden transition-all hover-lift press animate-reveal stagger-2">
                  <div className="absolute top-0 right-0 w-20 h-20 bg-gradient-to-bl from-[#C85A17]/[0.035] to-transparent rounded-bl-full pointer-events-none" />
                  <span className="text-xs text-coffee-muted font-medium block">
                    Esta semana
                  </span>
                  <span className="text-lg sm:text-xl font-bold font-mono text-terracotta tabular-nums mt-0.5 block">
                    <AnimatedCounter value={hoursThisWeek} decimals={1} suffix="h" />
                  </span>
                </div>

                <div className="bg-[#FAF7F2] p-3 sm:p-4 rounded-2xl border border-[#E8E1D7] text-center shadow-xs relative overflow-hidden transition-all hover-lift press animate-reveal stagger-3">
                  <div className="absolute top-0 right-0 w-20 h-20 bg-gradient-to-bl from-[#C85A17]/[0.035] to-transparent rounded-bl-full pointer-events-none" />
                  <span className="text-xs text-coffee-muted font-medium block">
                    Dias estudados
                  </span>
                  <span className="text-lg sm:text-xl font-bold font-mono text-coffee tabular-nums mt-0.5 block">
                    <AnimatedCounter value={totalCompletedDays ?? ((baseDays || 0) + daysStudiedCount)} />
                  </span>
                  {baseDays > 0 && (
                    <span className="text-[10px] text-coffee-muted block mt-0.5">
                      ({baseDays} base + {daysStudiedCount} no app)
                    </span>
                  )}
                </div>
              </div>

              {/* Mini Gráfico com Barras Finas (Sem Moldura de Card Individual) */}
              <div className="bg-[#FAF7F2] rounded-3xl p-5 sm:p-6 border border-[#E8E1D7] shadow-xs space-y-4 relative overflow-hidden transition-all hover-lift animate-reveal stagger-4">
                <div className="absolute top-0 right-0 w-44 h-44 bg-gradient-to-bl from-[#C85A17]/[0.05] to-transparent rounded-bl-full pointer-events-none" />
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-surface-border/60 pb-3">
                  <div>
                    <h3 className="text-sm font-semibold text-coffee flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-terracotta" />
                      Ritmo dos últimos 7 dias
                    </h3>
                    <p className="text-xs text-coffee-muted mt-0.5">
                      Meta diária: {workTargetHours}h / dia
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSubTab('graficos')}
                    className="btn-secondary-tactile text-xs font-bold px-3 py-1.5 rounded-xl text-terracotta flex items-center gap-1.5 self-start sm:self-center cursor-pointer min-h-[36px]"
                  >
                    <span>Ver gráficos detalhados</span>
                    <BarChart3 className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Barras finas sobre baseline limpo */}
                <div className="grid grid-cols-7 gap-2 pt-2 items-end min-h-[120px] px-2">
                  {last7DaysMini.items.map((day) => {
                    const heightPercent = Math.max(
                      day.hours > 0 ? (day.hours / last7DaysMini.maxH) * 100 : 4,
                      4
                    );
                    return (
                      <div key={day.dateStr} className="flex flex-col items-center gap-1.5 group">
                        <span
                          className={`font-mono text-[11px] tabular-nums ${
                            day.isToday ? 'font-bold text-terracotta' : 'text-coffee-muted'
                          }`}
                        >
                          {day.hours > 0 ? `${day.hours}h` : ''}
                        </span>
                        <div className="w-full flex justify-center items-end h-20 sm:h-24">
                          <div
                            style={{ height: `${heightPercent}%` }}
                            className={`w-2.5 sm:w-3 rounded-full transition-all duration-300 ${
                              day.hours >= workTargetHours
                                ? 'bg-[#C85A17]'
                                : day.hours > 0
                                ? 'bg-[#E3A27A]'
                                : 'bg-[#E5DCD3]'
                            } ${day.isToday ? 'ring-2 ring-terracotta/40' : ''}`}
                          />
                        </div>
                        <span
                          className={`text-xs ${
                            day.isToday ? 'text-terracotta font-bold' : 'text-coffee font-medium'
                          }`}
                        >
                          {day.initial}
                        </span>
                        <span className="text-[10px] font-mono text-coffee-muted">
                          {day.isToday ? 'Hoje' : day.dayNumber}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </section>
      )}

      {/* =========================================================================
          SEÇÃO 2: GRÁFICOS COMPLETOS (CLOVIN TÁTIL)
          ========================================================================= */}
      {subTab === 'graficos' && (
        <section className="space-y-3 animate-in fade-in">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-terracotta/15 text-terracotta flex items-center justify-center font-bold shrink-0">
              <BarChart3 className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black text-coffee">
                Gráficos Detalhados
              </h2>
              <p className="text-xs text-coffee-muted">
                Distribuição por período (7d, 30d, 12 semanas), média móvel e metas.
              </p>
            </div>
          </div>

          <GraficoDistribuicaoHoras
            history={history}
            workTargetHours={workTargetHours}
            offTargetHours={offTargetHours}
            onStartPomodoro={onStartPomodoro}
          />
        </section>
      )}

      {/* =========================================================================
          SEÇÃO 3: RANKING DA COMUNIDADE (SEM REPETIR NAS OUTRAS ABAS)
          ========================================================================= */}
      {subTab === 'ranking' && (
        <section className="space-y-3 animate-in fade-in">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-500/15 text-amber-800 flex items-center justify-center font-bold shrink-0">
              <Trophy className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black text-coffee">
                Ranking da Comunidade
              </h2>
              <p className="text-xs text-coffee-muted">
                Participação opt-in: constância e horas reais dos alunos Clovin DEV.
              </p>
            </div>
          </div>

          <div className="bg-[#FAF7F2] rounded-3xl p-5 sm:p-7 border border-[#E8E1D7] shadow-xs space-y-5 relative overflow-hidden transition-all">
            {/* Decoração sutil de calor de linho/terracota no canto */}
            <div className="absolute top-0 right-0 w-48 h-48 bg-gradient-to-bl from-[#C85A17]/[0.055] via-[#C85A17]/[0.02] to-transparent rounded-bl-full pointer-events-none" />
            <div className="absolute bottom-0 left-0 w-32 h-32 bg-gradient-to-tr from-[#A25265]/[0.025] to-transparent rounded-tr-full pointer-events-none" />
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center">
                  <Trophy className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-coffee flex items-center gap-2">
                    Classificação Semanal • Comunidade Clovin DEV
                  </h3>
                  <p className="text-xs text-coffee-muted">
                    Apenas alunos com ranking ativado nas configurações.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 self-start sm:self-center">
                <Link
                  href="/ranking"
                  target="_blank"
                  className="btn-secondary-tactile px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 text-coffee-muted hover:text-coffee cursor-pointer whitespace-nowrap"
                  title="Abrir página pública de classificação"
                >
                  <ExternalLink size={13} className="text-terracotta" />
                  <span>Página Pública</span>
                </Link>

                <button
                  onClick={() => setIsInviteOpen(true)}
                  className="btn-secondary-tactile px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <UserPlus className="w-3.5 h-3.5 text-terracotta" />
                  Convidar Colega
                </button>
              </div>
            </div>

            {/* Banner Dispensável de Opt-in no Ranking para quem ainda não decidiu */}
            {!currentUserInLeaderboard && !isOptInBannerDismissed && (
              <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
                <div className="flex items-start gap-2.5">
                  <Trophy size={16} className="text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-coffee block">
                      Quer aparecer no ranking da comunidade Clovin DEV?
                    </span>
                    <span className="text-coffee-muted block mt-0.5">
                      Apenas seu apelido público e horas semanais de estudo ficam visíveis. Seu e-mail nunca é exibido e você pode sair a qualquer momento no seu perfil.
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                  <button
                    onClick={handleOptIn}
                    disabled={isOptingIn}
                    className="btn-tactile px-3 py-1.5 rounded-xl font-bold text-xs cursor-pointer shadow-xs"
                  >
                    {isOptingIn ? 'Ativando...' : 'Entrar no Ranking'}
                  </button>
                  <button
                    onClick={handleDismissBanner}
                    className="btn-secondary-tactile px-3 py-1.5 rounded-xl font-bold text-xs text-coffee-muted cursor-pointer"
                  >
                    Agora não
                  </button>
                </div>
              </div>
            )}

            {/* Banner Informativo das Regras do Ranking Justo */}
            <div className="p-3 bg-canvas/80 rounded-2xl border border-surface-border text-xs text-coffee-muted flex items-start gap-2.5">
              <Shield className="w-4 h-4 text-terracotta shrink-0 mt-0.5" />
              <div>
                <strong className="text-coffee font-semibold block">Regras do Ranking Justo:</strong>
                <span>Horas via Pomodoro contam 100%. Horas manuais valem no máximo 2h por dia no ranking público da comunidade, mas contam 100% no seu gráfico e painel pessoal. Teto máximo de 12h/dia.</span>
              </div>
            </div>

            {/* Estado Vazio Amigável Quando Não Há Participantes */}
        {sortedLeaderboard.length === 0 ? (
          <div className="py-10 px-4 text-center space-y-3 bg-canvas/40 rounded-2xl border border-dashed border-surface-border">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/10 text-amber-700 flex items-center justify-center mx-auto text-2xl">
              🏆
            </div>
            <h4 className="text-sm font-bold text-coffee">
              Nenhum participante no ranking público ainda
            </h4>
            <p className="text-xs text-coffee-muted max-w-md mx-auto leading-relaxed">
              O ranking mostra apenas quem optou por participar. Para aparecer aqui, acesse suas <strong>Configurações de Perfil</strong> e ative a opção <strong>&quot;Participar do ranking público&quot;</strong>!
            </p>
          </div>
        ) : (
          <>
            {/* Pódio dos 3 Primeiros Colocados */}
            <div className="grid grid-cols-3 gap-2 sm:gap-4 pt-2 pb-1">
              {/* 2º Lugar */}
              {sortedLeaderboard[1] ? (
                <div className="bg-canvas p-3 sm:p-4 rounded-2xl border border-surface-border text-center flex flex-col justify-between order-1 sm:order-1 mt-4">
                  <div>
                    <span className="text-2xl sm:text-3xl">🥈</span>
                    <span className="text-[10px] font-bold text-coffee-muted block uppercase tracking-wider mt-1">
                      2º Lugar
                    </span>
                    <h4 className="text-xs sm:text-sm font-bold text-coffee truncate mt-0.5">
                      {sortedLeaderboard[1].name}
                    </h4>
                  </div>
                  <div className="mt-2 pt-2 border-t border-surface-border/60">
                    <span className="text-base sm:text-lg font-extrabold font-mono text-coffee tabular-nums">
                      {sortedLeaderboard[1].hoursThisWeek}h
                    </span>
                    <span className="text-[10px] text-coffee-faint block">nesta semana</span>
                  </div>
                </div>
              ) : (
                <div className="order-1" />
              )}

              {/* 1º Lugar (Destaque Terracota) */}
              {sortedLeaderboard[0] && (
                <div className="bg-terracotta/10 border-2 border-terracotta p-3.5 sm:p-5 rounded-2xl sm:rounded-3xl text-center flex flex-col justify-between order-2 sm:order-2 shadow-xs scale-105">
                  <div>
                    <span className="text-3xl sm:text-4xl">👑</span>
                    <span className="text-[10px] font-extrabold text-terracotta block uppercase tracking-wider mt-1">
                      1º Lugar Geral
                    </span>
                    <h4 className="text-sm sm:text-base font-extrabold text-coffee truncate mt-0.5">
                      {sortedLeaderboard[0].name}
                    </h4>
                    <span className="text-[10px] text-emerald-800 bg-emerald-100 font-bold px-1.5 py-0.5 rounded-full inline-block mt-1">
                      {sortedLeaderboard[0].streakDays} dias seguidos
                    </span>
                  </div>
                  <div className="mt-3 pt-2 border-t border-terracotta/30">
                    <span className="text-xl sm:text-2xl font-black font-mono text-terracotta tabular-nums">
                      {sortedLeaderboard[0].hoursThisWeek}h
                    </span>
                    <span className="text-[10px] text-coffee-muted block font-medium">
                      nesta semana ({sortedLeaderboard[0].hoursTotal}h tot.)
                    </span>
                  </div>
                </div>
              )}

              {/* 3º Lugar */}
              {sortedLeaderboard[2] ? (
                <div className="bg-canvas p-3 sm:p-4 rounded-2xl border border-surface-border text-center flex flex-col justify-between order-3 sm:order-3 mt-6">
                  <div>
                    <span className="text-2xl sm:text-3xl">🥉</span>
                    <span className="text-[10px] font-bold text-coffee-muted block uppercase tracking-wider mt-1">
                      3º Lugar
                    </span>
                    <h4 className="text-xs sm:text-sm font-bold text-coffee truncate mt-0.5">
                      {sortedLeaderboard[2].name}
                    </h4>
                  </div>
                  <div className="mt-2 pt-2 border-t border-surface-border/60">
                    <span className="text-base sm:text-lg font-extrabold font-mono text-coffee tabular-nums">
                      {sortedLeaderboard[2].hoursThisWeek}h
                    </span>
                    <span className="text-[10px] text-coffee-faint block">nesta semana</span>
                  </div>
                </div>
              ) : (
                <div className="order-3" />
              )}
            </div>

            {/* Lista Completa de Classificação */}
            <div className="space-y-2 pt-2">
              {sortedLeaderboard.map((user, idx) => {
                const rank = idx + 1;

                return (
                  <div
                    key={user.id}
                    className={`interactive-item hover-lift press p-3 sm:p-3.5 rounded-2xl border flex items-center justify-between gap-3 ${user.isCurrentUser
                      ? 'bg-terracotta/5 border-terracotta/30 shadow-xs'
                      : 'bg-canvas/50 border-surface-border'
                      }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-7 h-7 rounded-xl flex items-center justify-center font-mono font-bold text-xs shrink-0 ${rank === 1
                          ? 'bg-terracotta text-white shadow-xs'
                          : rank === 2
                            ? 'bg-slate-300 text-slate-800'
                            : rank === 3
                              ? 'bg-amber-600/30 text-amber-900'
                              : 'bg-canvas border border-surface-border text-coffee-muted'
                          }`}
                      >
                        #{rank}
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h4 className="font-bold text-sm text-coffee truncate">
                            {user.name}
                          </h4>
                          {user.isCurrentUser && (
                            <span className="px-1.5 py-0.2 rounded-md bg-terracotta text-white font-mono text-[9px] font-bold uppercase tracking-wider">
                              Você
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-coffee-muted truncate mt-0.5">
                          {user.currentGoal}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 sm:gap-4 shrink-0 text-right">
                      <div>
                        <span className="text-sm sm:text-base font-extrabold font-mono text-coffee tabular-nums">
                          {user.hoursThisWeek}h
                        </span>
                        <span className="text-[10px] text-coffee-faint block">
                          na semana
                        </span>
                      </div>

                      <div className="hidden sm:block">
                        <span className="px-2 py-0.5 rounded-lg text-xs font-bold bg-canvas border border-surface-border text-coffee flex items-center gap-1">
                          <Flame size={12} className="text-amber-600" /> {user.streakDays}d
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
        </section>
      )}

      {/* Modal Convidar Colega */}
      {isInviteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in">
          <div className="bg-card w-full max-w-md rounded-3xl p-6 border border-surface-border shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-surface-border pb-3">
              <h3 className="text-base font-bold text-coffee flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-terracotta" />
                Convidar Colegas para a Comunidade
              </h3>
              <button
                onClick={() => setIsInviteOpen(false)}
                className="p-1 rounded-lg text-coffee-muted hover:text-coffee cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <p className="text-xs text-coffee-muted leading-relaxed">
              Compartilhe seu link de convite. Quando seus amigos criarem conta e ativarem a participação no ranking, vocês poderão acompanhar o ritmo de estudo juntos!
            </p>

            <div className="space-y-2">
              <label className="block text-xs font-bold text-coffee">Link de Cadastro:</label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={
                    typeof window !== 'undefined'
                      ? `${window.location.origin}/cadastro`
                      : 'https://organize-estudo.vercel.app/cadastro'
                  }
                  className="w-full px-3 py-2 bg-canvas rounded-xl border border-surface-border text-coffee text-xs font-mono"
                />
                <button
                  onClick={handleCopyLink}
                  className="btn-tactile px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  {copied ? <Check size={14} /> : <Copy size={14} />}
                  <span>{copied ? 'Copiado!' : 'Copiar'}</span>
                </button>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setIsInviteOpen(false)}
                className="btn-secondary-tactile px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
