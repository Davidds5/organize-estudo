'use client';

import React, { useState } from 'react';
import { StudyDayRecord, LeaderboardUser } from '@/types';
import {
  getChartDataByWeek,
  getChartDataByMonth,
  getChartDataByYear,
  DayBarData,
} from '@/lib/storage';
import {
  BarChart3,
  Calendar,
  Trophy,
  Flame,
  Plus,
  Users,
} from 'lucide-react';

interface GraficosEstudoProps {
  history: StudyDayRecord[];
  last7Days: DayBarData[];
  leaderboard: LeaderboardUser[];
  avgHoursPerStudyDay: number;
  onAddLeaderboardUser?: (user: LeaderboardUser) => void;
}

type PeriodTab = 'dia' | 'semana' | 'mes' | 'ano';

export function GraficosEstudo({
  history,
  last7Days,
  leaderboard,
  avgHoursPerStudyDay,
  onAddLeaderboardUser,
}: GraficosEstudoProps) {
  const [activeTab, setActiveTab] = useState<PeriodTab>('dia');
  const [isAddUserOpen, setIsAddUserOpen] = useState(false);
  const [newUserName, setNewUserName] = useState('');
  const [newUserHours, setNewUserHours] = useState(5.0);
  const [newUserGoal, setNewUserGoal] = useState('');

  // Dados para cada período
  const weekData = getChartDataByWeek(history);
  const monthData = getChartDataByMonth(history);
  const yearData = getChartDataByYear(history);

  // Ordenação do Leaderboard por horas desta semana
  const sortedLeaderboard = [...leaderboard].sort(
    (a, b) => b.hoursThisWeek - a.hoursThisWeek || b.hoursTotal - a.hoursTotal
  );

  const handleAddUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserName.trim() || !onAddLeaderboardUser) return;

    onAddLeaderboardUser({
      id: `user-${Date.now()}`,
      name: newUserName.trim(),
      hoursThisWeek: Number(newUserHours),
      hoursTotal: Number(newUserHours) * 4,
      streakDays: 1,
      currentGoal: newUserGoal.trim() || 'Estudo Focado',
    });

    setNewUserName('');
    setNewUserGoal('');
    setIsAddUserOpen(false);
  };

  // Cálculo de dados para a aba ativa
  let currentBars: { label: string; subLabel?: string; hours: number; isCurrent?: boolean }[] = [];
  let periodTitle = '';
  let periodSubtitle = '';

  if (activeTab === 'dia') {
    periodTitle = 'Distribuição Diária de Horas (Últimos 7 Dias)';
    periodSubtitle = `Média: ${avgHoursPerStudyDay}h por dia estudado`;
    currentBars = last7Days.map((d) => ({
      label: d.dayLabel,
      subLabel: d.shortDate,
      hours: d.hours,
      isCurrent: d.isToday,
    }));
  } else if (activeTab === 'semana') {
    periodTitle = 'Comparativo de Horas por Semana (Últimas 6 Semanas)';
    const thisWeek = weekData[weekData.length - 1]?.hours || 0;
    const lastWeek = weekData[weekData.length - 2]?.hours || 0;
    const diff = Number((thisWeek - lastWeek).toFixed(1));
    periodSubtitle =
      diff >= 0
        ? `+${diff}h em relação à semana passada`
        : `${diff}h em relação à semana passada`;
    currentBars = weekData;
  } else if (activeTab === 'mes') {
    periodTitle = 'Evolução Mensal de Horas de Estudo';
    const totalYear = monthData.reduce((acc, cur) => acc + cur.hours, 0);
    periodSubtitle = `Total de ${totalYear.toFixed(1)}h acumuladas nos últimos meses`;
    currentBars = monthData;
  } else {
    periodTitle = 'Histórico Anual de Aprendizado';
    periodSubtitle = 'Consolidação de longo prazo rumo ao pleno';
    currentBars = yearData;
  }

  const maxVal = Math.max(1, ...currentBars.map((b) => b.hours));

  return (
    <div className="space-y-6">
      {/* =========================================================================
          SEÇÃO 1: GRÁFICOS VISUAIS ELEGANTES (DIA, SEMANA, MÊS, ANO)
          ========================================================================= */}
      <div className="bg-card rounded-3xl p-5 sm:p-7 border border-surface-border shadow-sm space-y-5">
        {/* Topo do Card de Gráficos */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-terracotta/10 text-terracotta flex items-center justify-center">
                <BarChart3 className="w-4 h-4" />
              </div>
              <h3 className="text-base sm:text-lg font-bold text-coffee">
                Métricas & Gráficos de Aprendizado
              </h3>
            </div>
            <p className="text-xs text-coffee-muted mt-0.5">
              Compare seu ritmo e veja a constância do seu código ao longo do tempo.
            </p>
          </div>

          {/* Abas Táteis: Dia / Semana / Mês / Ano */}
          <div className="inline-flex items-center bg-canvas p-1 rounded-xl border border-surface-border self-start sm:self-center">
            <button
              onClick={() => setActiveTab('dia')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                activeTab === 'dia' ? 'btn-tactile' : 'text-coffee-muted hover:text-coffee'
              }`}
            >
              Dia
            </button>

            <button
              onClick={() => setActiveTab('semana')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                activeTab === 'semana' ? 'btn-tactile' : 'text-coffee-muted hover:text-coffee'
              }`}
            >
              Semana
            </button>

            <button
              onClick={() => setActiveTab('mes')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                activeTab === 'mes' ? 'btn-tactile' : 'text-coffee-muted hover:text-coffee'
              }`}
            >
              Mês
            </button>

            <button
              onClick={() => setActiveTab('ano')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                activeTab === 'ano' ? 'btn-tactile' : 'text-coffee-muted hover:text-coffee'
              }`}
            >
              Ano
            </button>
          </div>
        </div>

        {/* Resumo da aba atual */}
        <div className="flex items-center justify-between text-xs pt-1 px-1">
          <span className="font-bold text-coffee flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-terracotta" />
            {periodTitle}
          </span>
          <span className="font-mono text-coffee-muted font-medium bg-canvas px-2.5 py-1 rounded-lg border border-surface-border">
            {periodSubtitle}
          </span>
        </div>

        {/* Gráfico de Barras Moderno e Polido com Eixo e Gradiente Terracota */}
        <div className="bg-canvas/60 rounded-2xl p-4 sm:p-6 border border-surface-border">
          <div className="h-48 sm:h-56 flex items-end justify-between gap-2 sm:gap-4 pt-6 pb-2 px-1">
            {currentBars.map((bar, idx) => {
              const heightPct = Math.round((bar.hours / maxVal) * 100);

              return (
                <div key={idx} className="flex-1 flex flex-col items-center justify-end h-full group">
                  {/* Tooltip / Valor acima da barra */}
                  <span
                    className={`text-[11px] font-mono font-bold tabular-nums mb-1.5 transition-all ${
                      bar.isCurrent
                        ? 'text-terracotta scale-110'
                        : bar.hours > 0
                        ? 'text-coffee group-hover:scale-105'
                        : 'text-coffee-faint opacity-50'
                    }`}
                  >
                    {bar.hours > 0 ? `${bar.hours}h` : '-'}
                  </span>

                  {/* Barra Elegante com cantos arredondados */}
                  <div className="w-full max-w-[42px] bg-surface-muted rounded-t-xl overflow-hidden flex items-end h-32 sm:h-36 border border-surface-border/60 shadow-inner">
                    <div
                      className={`w-full rounded-t-xl transition-all duration-700 ease-out ${
                        bar.isCurrent
                          ? 'bg-gradient-to-t from-[#C85A17] to-[#A25265] shadow-xs'
                          : bar.hours > 0
                          ? 'bg-gradient-to-t from-[#B07255] to-[#C88A72]'
                          : 'bg-transparent'
                      }`}
                      style={{ height: `${Math.max(bar.hours > 0 ? 12 : 0, heightPct)}%` }}
                    />
                  </div>

                  {/* Rótulo inferior */}
                  <div className="text-center mt-2">
                    <span
                      className={`text-xs block font-bold leading-tight ${
                        bar.isCurrent ? 'text-terracotta' : 'text-coffee'
                      }`}
                    >
                      {bar.label}
                    </span>
                    {bar.subLabel && (
                      <span className="text-[10px] text-coffee-faint font-mono block">
                        {bar.subLabel}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* =========================================================================
          SEÇÃO 2: RANKING / LEADERBOARD DOS ALUNOS (COMUNIDADE CLOVIN DEV)
          ========================================================================= */}
      <div className="bg-card rounded-3xl p-5 sm:p-7 border border-surface-border shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center">
              <Trophy className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-coffee flex items-center gap-2">
                Ranking de Estudos • Comunidade Clovin DEV
              </h3>
              <p className="text-xs text-coffee-muted">
                Quem estudou mais horas e manteve maior constância na semana fica no topo!
              </p>
            </div>
          </div>

          <button
            onClick={() => setIsAddUserOpen(true)}
            className="btn-secondary-tactile px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 self-start sm:self-center"
          >
            <Plus className="w-3.5 h-3.5" />
            Adicionar Aluno/Colega
          </button>
        </div>

        {/* Pódio dos 3 Primeiros Colocados */}
        <div className="grid grid-cols-3 gap-2 sm:gap-4 pt-2 pb-1">
          {/* 2º Lugar */}
          {sortedLeaderboard[1] && (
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
                  🔥 {sortedLeaderboard[0].streakDays} dias seguidos
                </span>
              </div>
              <div className="mt-2 pt-2 border-t border-terracotta/20">
                <span className="text-xl sm:text-2xl font-black font-mono text-terracotta tabular-nums">
                  {sortedLeaderboard[0].hoursThisWeek}h
                </span>
                <span className="text-[10px] text-coffee-muted block">nesta semana ({sortedLeaderboard[0].hoursTotal}h tot.)</span>
              </div>
            </div>
          )}

          {/* 3º Lugar */}
          {sortedLeaderboard[2] && (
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
          )}
        </div>

        {/* Tabela do Ranking Completo */}
        <div className="space-y-2 pt-2">
          {sortedLeaderboard.map((user, rank) => {
            return (
              <div
                key={user.id}
                className={`flex items-center justify-between p-3 sm:p-3.5 rounded-2xl border transition-all ${
                  user.isCurrentUser
                    ? 'bg-terracotta/5 border-terracotta shadow-xs ring-1 ring-terracotta/20'
                    : 'bg-card border-surface-border hover:bg-canvas'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-7 h-7 rounded-xl flex items-center justify-center font-mono font-bold text-xs flex-shrink-0 ${
                      rank === 0
                        ? 'bg-amber-400 text-amber-950 shadow-xs'
                        : rank === 1
                        ? 'bg-slate-300 text-slate-800'
                        : rank === 2
                        ? 'bg-amber-600/30 text-amber-900'
                        : 'bg-canvas text-coffee-muted'
                    }`}
                  >
                    #{rank + 1}
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-xs sm:text-sm text-coffee truncate">
                        {user.name}
                      </span>
                      {user.isCurrentUser && (
                        <span className="text-[10px] bg-terracotta text-white font-extrabold px-1.5 py-0.2 rounded">
                          Você
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] text-coffee-muted truncate block">
                      {user.currentGoal}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-3 sm:gap-4 flex-shrink-0 text-right">
                  <div>
                    <span className="text-xs sm:text-sm font-extrabold font-mono text-coffee tabular-nums block">
                      {user.hoursThisWeek}h
                    </span>
                    <span className="text-[10px] text-coffee-faint block">na semana</span>
                  </div>

                  <div className="hidden xs:block text-right">
                    <span className="text-xs font-mono font-semibold text-coffee-muted tabular-nums block">
                      {user.hoursTotal}h
                    </span>
                    <span className="text-[10px] text-coffee-faint block">total</span>
                  </div>

                  <span className="px-2 py-0.5 rounded-lg text-xs font-bold bg-canvas border border-surface-border text-coffee flex items-center gap-1">
                    <Flame className="w-3.5 h-3.5 text-amber-600" />
                    {user.streakDays}d
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Modal Adicionar Aluno no Ranking */}
      {isAddUserOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-card w-full max-w-sm rounded-3xl border border-surface-border shadow-2xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-surface-border pb-3">
              <h4 className="text-base font-bold text-coffee flex items-center gap-2">
                <Users className="w-4 h-4 text-terracotta" />
                Adicionar Colega no Ranking
              </h4>
              <button
                onClick={() => setIsAddUserOpen(false)}
                className="text-coffee-faint hover:text-coffee"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddUser} className="space-y-3 text-xs sm:text-sm">
              <div>
                <label className="block font-bold text-coffee mb-1">Nome do Colega:</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Gabriel Dev"
                  value={newUserName}
                  onChange={(e) => setNewUserName(e.target.value)}
                  className="w-full px-3 py-2 bg-canvas rounded-xl border border-surface-border text-coffee font-medium"
                />
              </div>

              <div>
                <label className="block font-bold text-coffee mb-1">Horas Estudadas na Semana:</label>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  max="100"
                  required
                  value={newUserHours}
                  onChange={(e) => setNewUserHours(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-canvas rounded-xl border border-surface-border font-mono font-bold text-coffee"
                />
              </div>

              <div>
                <label className="block font-bold text-coffee mb-1">Meta / Foco Atual:</label>
                <input
                  type="text"
                  placeholder="Ex: Java 21 & Spring Boot"
                  value={newUserGoal}
                  onChange={(e) => setNewUserGoal(e.target.value)}
                  className="w-full px-3 py-2 bg-canvas rounded-xl border border-surface-border text-coffee font-medium"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-surface-border">
                <button
                  type="button"
                  onClick={() => setIsAddUserOpen(false)}
                  className="btn-secondary-tactile px-3 py-1.5 rounded-xl text-xs font-bold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="btn-tactile px-4 py-1.5 rounded-xl text-xs font-bold"
                >
                  Adicionar ao Ranking
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
