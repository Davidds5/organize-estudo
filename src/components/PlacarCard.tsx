'use client';

import React from 'react';
import { Target, Clock, AlertTriangle, Sparkles, Download, Flame, Trophy, CalendarDays, Compass, Share2 } from 'lucide-react';
import { AnimatedCounter } from './AnimatedCounter';

interface PlacarCardProps {
  totalTargetDays: number;
  completedDays: number;
  remainingDays: number;
  progressPercent: number;
  currentMilestone: string;
  isBackupWarning: boolean;
  onExportBackup: () => void;
  onShareProgress?: () => void;
  currentStreak: number;
  maxStreak: number;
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
  onShareProgress,
  currentStreak,
  maxStreak,
  projectedDateStr,
}: PlacarCardProps) {
  return (
    <div className="space-y-4">
      {/* Alerta de Backup Semanal */}
      {isBackupWarning && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3 sm:p-4 flex items-center justify-between gap-3 text-amber-900 shadow-sm animate-pulse">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0" />
            <p className="text-xs sm:text-sm font-medium">
              <strong className="font-bold">Lembrete:</strong> Faz mais de 7 dias que você não exporta o backup dos seus estudos.
            </p>
          </div>
          <button
            onClick={onExportBackup}
            className="btn-secondary-tactile px-3 py-1.5 rounded-lg text-xs font-bold text-amber-900 flex items-center gap-1.5 whitespace-nowrap bg-white"
          >
            <Download className="w-3.5 h-3.5" />
            Backup
          </button>
        </div>
      )}

      {/* Card Hero Principal - Placar 180 Dias Limpo e Moderno */}
      <div className="bg-card rounded-3xl p-5 sm:p-7 border border-surface-border shadow-sm relative overflow-hidden">
        {/* Glow decorativo suave */}
        <div className="absolute -right-16 -top-16 w-56 h-56 bg-terracotta/5 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          {/* Lado Esquerdo: Meta Oficial & Dias Estudados */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-surface-muted border border-surface-border text-xs font-bold text-coffee-muted">
                <Target className="w-3.5 h-3.5 text-terracotta" />
                <span>META OFICIAL: 180 DIAS EFETIVOS</span>
              </div>

              {onShareProgress && (
                <button
                  type="button"
                  onClick={onShareProgress}
                  className="btn-secondary-tactile px-3 py-1 rounded-xl text-xs font-bold text-terracotta flex items-center gap-1.5 cursor-pointer shadow-2xs hover:border-terracotta"
                  title="Compartilhar progresso no WhatsApp, Stories e LinkedIn"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>Compartilhar</span>
                </button>
              )}
            </div>

            <div className="flex items-baseline gap-3">
              <span className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-[#1F140E] font-mono tabular-nums tracking-tight">
                <AnimatedCounter value={completedDays} />
              </span>
              <span className="text-xl sm:text-2xl text-coffee-faint font-mono font-medium">
                / {totalTargetDays} dias
              </span>
            </div>

            <p className="text-xs sm:text-sm text-coffee-muted">
              Contagem baseada em dias distintos com estudo real. Sem desculpas rumo ao topo.
            </p>
          </div>

          {/* Lado Direito: Métricas em Cards Táteis */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3 w-full md:w-auto">
            <div className="bg-canvas/80 p-3 sm:p-3.5 rounded-2xl border border-surface-border hover-lift">
              <div className="flex items-center gap-1.5 text-xs text-coffee-faint mb-1">
                <Clock className="w-3.5 h-3.5 text-terracotta" />
                <span>Restantes</span>
              </div>
              <div className="text-xl sm:text-2xl font-extrabold text-coffee font-mono tabular-nums">
                <AnimatedCounter value={remainingDays} />
              </div>
              <span className="text-[10px] text-coffee-muted">dias de foco</span>
            </div>

            <div className="bg-canvas/80 p-3 sm:p-3.5 rounded-2xl border border-surface-border hover-lift">
              <div className="flex items-center gap-1.5 text-xs text-coffee-faint mb-1">
                <Sparkles className="w-3.5 h-3.5 text-terracotta" />
                <span>Progresso</span>
              </div>
              <div className="text-xl sm:text-2xl font-extrabold text-terracotta font-mono tabular-nums">
                <AnimatedCounter value={progressPercent} suffix="%" />
              </div>
              <span className="text-[10px] text-coffee-muted">da jornada</span>
            </div>

            <div className="col-span-2 sm:col-span-1 bg-canvas/80 p-3 sm:p-3.5 rounded-2xl border border-surface-border flex sm:flex-col justify-between items-center sm:items-start">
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

        {/* Barra de Progresso Tátil Terracota */}
        <div className="mt-5 pt-4 border-t border-surface-border/80">
          <div className="flex items-center justify-between text-xs font-semibold text-coffee-muted mb-2">
            <span>Evolução Geral dos 180 Dias</span>
            <span className="font-mono tabular-nums text-terracotta font-bold">{progressPercent}%</span>
          </div>

          <div className="w-full h-3.5 bg-canvas rounded-full overflow-hidden p-0.5 border border-surface-border">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#C85A17] to-[#8E3608] transition-all duration-700 ease-out shadow-inner"
              style={{ width: `${Math.max(3, progressPercent)}%` }}
            />
          </div>
        </div>

        {/* Marco Atual & Projeção */}
        <div className="mt-4 p-3 bg-terracotta/5 rounded-2xl border border-terracotta/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-7 h-7 rounded-xl bg-terracotta text-white flex items-center justify-center flex-shrink-0 shadow-xs">
              <Compass className="w-4 h-4 text-[#FAF6F0]" />
            </div>
            <div className="min-w-0">
              <span className="text-[10px] uppercase font-bold text-terracotta tracking-wider block">
                Marco Atual:
              </span>
              <p className="text-xs sm:text-sm font-bold text-coffee line-clamp-2 leading-snug">
                {currentMilestone}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:text-right flex-shrink-0 pl-1 border-t sm:border-t-0 border-surface-border/60 pt-2 sm:pt-0">
            <CalendarDays className="w-3.5 h-3.5 text-terracotta" />
            <span className="text-xs font-medium text-coffee-muted">
              Previsão de Conclusão: <strong className="text-coffee font-mono font-bold">{projectedDateStr}</strong>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
