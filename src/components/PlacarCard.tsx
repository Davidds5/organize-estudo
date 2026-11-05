'use client';

import React from 'react';
import { Target, Clock, AlertTriangle, Sparkles, Download, Flame, Trophy, CalendarDays, Compass } from 'lucide-react';
import { DayBarData } from '@/lib/storage';

interface PlacarCardProps {
  totalTargetDays: number;
  completedDays: number;
  remainingDays: number;
  progressPercent: number;
  currentMilestone: string;
  isBackupWarning: boolean;
  onExportBackup: () => void;
  // Novos detalhes
  last7Days: DayBarData[];
  currentStreak: number;
  maxStreak: number;
  avgHoursPerStudyDay: number;
  projectedDateStr: string;
}

export function PlacarCard({
  totalTargetDays,
  completedDays,
  remainingDays,
  progressPercent,
  currentMilestone,
  isBackupWarning,
  onExportBackup,
  last7Days,
  currentStreak,
  maxStreak,
  avgHoursPerStudyDay,
  projectedDateStr,
}: PlacarCardProps) {
  // Encontrar o valor máximo de horas nos 7 dias para escalar o gráfico
  const maxHoursIn7Days = Math.max(2, ...last7Days.map((d) => d.hours));

  return (
    <div className="space-y-4">
      {/* Alerta de Backup Semanal */}
      {isBackupWarning && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3 sm:p-4 flex items-center justify-between gap-3 text-amber-900 shadow-sm animate-pulse">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0" />
            <p className="text-xs sm:text-sm font-medium">
              <strong className="font-bold">Lembrete de Segurança:</strong> Faz mais de 7 dias desde o último backup dos seus estudos.
            </p>
          </div>
          <button
            onClick={onExportBackup}
            className="btn-secondary-tactile px-3 py-1.5 rounded-lg text-xs font-bold text-amber-900 flex items-center gap-1.5 whitespace-nowrap bg-white"
          >
            <Download className="w-3.5 h-3.5" />
            Backup Agora
          </button>
        </div>
      )}

      {/* Card Hero Principal - Placar 180 Dias */}
      <div className="bg-card rounded-2xl sm:rounded-3xl p-5 sm:p-7 border border-surface-border shadow-sm relative overflow-hidden">
        {/* Fundo decorativo sutil */}
        <div className="absolute -right-16 -top-16 w-56 h-56 bg-terracotta/5 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          {/* Lado Esquerdo: Título & Placar dos Dias */}
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-surface-muted border border-surface-border text-xs font-bold text-coffee-muted">
              <Target className="w-3.5 h-3.5 text-terracotta" />
              <span>META OFICIAL: 180 DIAS EFETIVOS</span>
            </div>

            <div className="flex items-baseline gap-3">
              <span className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-[#1F140E] font-mono tabular-nums tracking-tight">
                {completedDays}
              </span>
              <span className="text-xl sm:text-2xl text-coffee-faint font-mono font-medium">
                / {totalTargetDays} dias
              </span>
            </div>

            <p className="text-xs sm:text-sm text-coffee-muted">
              Contagem baseada em dias distintos com registro. Mantenha o ritmo rumo ao Fullstack Pro.
            </p>
          </div>

          {/* Lado Direito: Métricas em Cards Táteis */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3 w-full md:w-auto">
            <div className="bg-canvas/80 p-3 sm:p-3.5 rounded-xl border border-surface-border">
              <div className="flex items-center gap-1.5 text-xs text-coffee-faint mb-1">
                <Clock className="w-3.5 h-3.5 text-terracotta" />
                <span>Restantes</span>
              </div>
              <div className="text-xl sm:text-2xl font-extrabold text-coffee font-mono tabular-nums">
                {remainingDays}
              </div>
              <span className="text-[10px] text-coffee-muted">dias de estudo</span>
            </div>

            <div className="bg-canvas/80 p-3 sm:p-3.5 rounded-xl border border-surface-border">
              <div className="flex items-center gap-1.5 text-xs text-coffee-faint mb-1">
                <Sparkles className="w-3.5 h-3.5 text-[#A25265]" />
                <span>Progresso</span>
              </div>
              <div className="text-xl sm:text-2xl font-extrabold text-terracotta font-mono tabular-nums">
                {progressPercent}%
              </div>
              <span className="text-[10px] text-coffee-muted">da meta total</span>
            </div>

            <div className="col-span-2 sm:col-span-1 bg-canvas/80 p-3 sm:p-3.5 rounded-xl border border-surface-border flex sm:flex-col justify-between items-center sm:items-start">
              <div className="flex items-center gap-1.5 text-xs text-coffee-faint mb-1">
                <Flame className="w-3.5 h-3.5 text-amber-600" />
                <span>Sequência</span>
              </div>
              <div className="text-xl sm:text-2xl font-extrabold text-amber-700 font-mono tabular-nums">
                {currentStreak} {currentStreak === 1 ? 'dia' : 'dias'}
              </div>
              <span className="text-[10px] text-coffee-muted font-medium flex items-center gap-1">
                <Trophy className="w-3 h-3 text-amber-500" /> Recorde: {maxStreak}d
              </span>
            </div>
          </div>
        </div>

        {/* Barra de Progresso Tátil */}
        <div className="mt-5 pt-4 border-t border-surface-border/80">
          <div className="flex items-center justify-between text-xs font-semibold text-coffee-muted mb-2">
            <span>Evolução Geral dos 180 Dias</span>
            <span className="font-mono tabular-nums text-terracotta font-bold">{progressPercent}%</span>
          </div>

          <div className="w-full h-3.5 bg-canvas rounded-full overflow-hidden p-0.5 border border-surface-border">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#C85A17] to-[#A25265] transition-all duration-700 ease-out shadow-inner"
              style={{ width: `${Math.max(3, progressPercent)}%` }}
            />
          </div>
        </div>

        {/* Marco Atual em Destaque (Correção: Ícone preenchido e elegante) */}
        <div className="mt-4 p-3 bg-terracotta/5 rounded-xl border border-terracotta/15 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-terracotta text-white flex items-center justify-center flex-shrink-0 shadow-xs">
              <Compass className="w-4 h-4 text-[#FAF6F0]" />
            </div>
            <div className="min-w-0">
              <span className="text-[10px] uppercase font-bold text-terracotta tracking-wider block">
                Marco Atual:
              </span>
              <p className="text-xs sm:text-sm font-bold text-coffee truncate">
                {currentMilestone}
              </p>
            </div>
          </div>

          {/* Projeção de Término */}
          <div className="text-right flex-shrink-0 pl-2">
            <span className="text-[10px] text-coffee-faint font-medium block">
              Projeção de Término:
            </span>
            <span className="text-xs font-mono font-bold text-coffee tabular-nums inline-flex items-center gap-1">
              <CalendarDays className="w-3.5 h-3.5 text-terracotta" />
              {projectedDateStr}
            </span>
          </div>
        </div>

        {/* Gráfico de Barras dos Últimos 7 Dias */}
        <div className="mt-5 pt-4 border-t border-surface-border/80">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-coffee flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-terracotta" />
              Horas Estudadas nos Últimos 7 Dias
            </span>
            <span className="text-xs font-mono text-coffee-muted">
              Média: <strong className="text-coffee font-bold">{avgHoursPerStudyDay}h</strong> / dia de estudo
            </span>
          </div>

          <div className="grid grid-cols-7 gap-1.5 sm:gap-2 items-end h-28 pt-2 pb-1 px-1 bg-canvas/60 rounded-xl border border-surface-border">
            {last7Days.map((day, idx) => {
              const heightPercent = maxHoursIn7Days > 0 ? Math.round((day.hours / maxHoursIn7Days) * 100) : 0;
              return (
                <div key={idx} className="flex flex-col items-center h-full justify-end gap-1 group">
                  <span className="text-[10px] font-mono font-bold text-coffee tabular-nums opacity-80 group-hover:opacity-100">
                    {day.hours > 0 ? `${day.hours}h` : '-'}
                  </span>
                  <div className="w-full max-w-[32px] bg-surface-muted rounded-t-md overflow-hidden flex items-end h-16 border border-surface-border/60">
                    <div
                      className={`w-full rounded-t-md transition-all duration-500 ${
                        day.isToday
                          ? 'bg-terracotta shadow-xs'
                          : day.hours > 0
                          ? 'bg-[#A25265]'
                          : 'bg-transparent'
                      }`}
                      style={{ height: `${Math.max(day.hours > 0 ? 15 : 0, heightPercent)}%` }}
                    />
                  </div>
                  <div className="text-center">
                    <span className={`text-[10px] block font-semibold ${day.isToday ? 'text-terracotta font-bold' : 'text-coffee-muted'}`}>
                      {day.dayLabel}
                    </span>
                    <span className="text-[9px] text-coffee-faint font-mono block">
                      {day.shortDate}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
