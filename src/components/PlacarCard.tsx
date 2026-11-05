'use client';

import React from 'react';
import { Target, Clock, AlertTriangle, ShieldCheck, Sparkles, Download } from 'lucide-react';

interface PlacarCardProps {
  totalTargetDays: number;
  completedDays: number;
  remainingDays: number;
  progressPercent: number;
  currentMilestone: string;
  isBackupWarning: boolean;
  onExportBackup: () => void;
}

export function PlacarCard({
  totalTargetDays,
  completedDays,
  remainingDays,
  progressPercent,
  currentMilestone,
  isBackupWarning,
  onExportBackup,
}: PlacarCardProps) {
  return (
    <div className="space-y-3">
      {/* Alerta de Backup Semanal (caso necessário) */}
      {isBackupWarning && (
        <div className="bg-amber-50 border border-amber-200/80 rounded-2xl p-3 sm:p-4 flex items-center justify-between gap-3 text-amber-900 shadow-sm animate-pulse">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0" />
            <p className="text-xs sm:text-sm font-medium">
              <strong className="font-bold">Lembrete de Segurança:</strong> Faz mais de 7 dias que você não exporta o backup dos seus estudos.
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
        <div className="absolute -right-16 -top-16 w-48 h-48 bg-terracotta/5 rounded-full blur-2xl pointer-events-none" />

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
              Apenas dias de estudo real diminuem a contagem. Sem atalhos, rumo ao topo.
            </p>
          </div>

          {/* Lado Direito: Métricas em Cards Táteis Menores */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 w-full md:w-auto">
            <div className="bg-canvas/80 p-3.5 rounded-xl border border-surface-border">
              <div className="flex items-center gap-1.5 text-xs text-coffee-faint mb-1">
                <Clock className="w-3.5 h-3.5 text-terracotta" />
                <span>Restantes</span>
              </div>
              <div className="text-2xl font-extrabold text-coffee font-mono tabular-nums">
                {remainingDays}
              </div>
              <span className="text-[10px] text-coffee-muted">dias de foco</span>
            </div>

            <div className="bg-canvas/80 p-3.5 rounded-xl border border-surface-border">
              <div className="flex items-center gap-1.5 text-xs text-coffee-faint mb-1">
                <Sparkles className="w-3.5 h-3.5 text-[#A25265]" />
                <span>Progresso</span>
              </div>
              <div className="text-2xl font-extrabold text-terracotta font-mono tabular-nums">
                {progressPercent}%
              </div>
              <span className="text-[10px] text-coffee-muted">da meta total</span>
            </div>

            <div className="col-span-2 sm:col-span-1 bg-canvas/80 p-3.5 rounded-xl border border-surface-border flex sm:flex-col justify-between items-center sm:items-start">
              <div className="flex items-center gap-1.5 text-xs text-coffee-faint mb-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                <span>Consistência</span>
              </div>
              <div className="text-lg font-bold text-coffee">
                Hardcore
              </div>
              <span className="text-[10px] text-emerald-700 font-semibold bg-emerald-50 px-1.5 py-0.5 rounded">
                Sem desculpas
              </span>
            </div>
          </div>
        </div>

        {/* Barra de Progresso Tátil com Gradiente Terracota */}
        <div className="mt-6 pt-5 border-t border-surface-border/80">
          <div className="flex items-center justify-between text-xs font-semibold text-coffee-muted mb-2">
            <span>Evolução da Jornada</span>
            <span className="font-mono tabular-nums text-terracotta">{progressPercent}% Concluído</span>
          </div>

          <div className="w-full h-3.5 sm:h-4 bg-canvas rounded-full overflow-hidden p-0.5 border border-surface-border">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#C85A17] to-[#A25265] transition-all duration-700 ease-out shadow-inner"
              style={{ width: `${Math.max(4, progressPercent)}%` }}
            />
          </div>
        </div>

        {/* Marco Atual em Destaque */}
        <div className="mt-4 p-3 bg-terracotta/5 rounded-xl border border-terracotta/15 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-terracotta animate-ping" />
            <span className="text-xs text-coffee-muted font-medium">Marco Atual:</span>
            <span className="text-xs sm:text-sm font-bold text-coffee">
              {currentMilestone}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

