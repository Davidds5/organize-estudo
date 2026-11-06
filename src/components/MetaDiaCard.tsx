'use client';

import React, { useState } from 'react';
import { Briefcase, Sun, Clock, CheckCircle2, ArrowRight, PlusCircle } from 'lucide-react';

interface MetaDiaCardProps {
  todayHours: number;
  workTargetHours: number;
  offTargetHours: number;
  totalAccumulatedHours: number;
  priorityTopic: string;
  onOpenRegisterModal: () => void;
  onNavigateToTrilha: () => void;
}

export function MetaDiaCard({
  todayHours,
  workTargetHours,
  offTargetHours,
  totalAccumulatedHours,
  priorityTopic,
  onOpenRegisterModal,
  onNavigateToTrilha,
}: MetaDiaCardProps) {
  const [dayType, setDayType] = useState<'trabalho' | 'folga'>('trabalho');

  const currentTargetHours = dayType === 'trabalho' ? workTargetHours : offTargetHours;
  const progressToday = Math.min(100, Math.round((todayHours / currentTargetHours) * 100));
  const isGoalReached = todayHours >= currentTargetHours;

  return (
    <div className="bg-card rounded-2xl sm:rounded-3xl p-5 sm:p-6 border border-surface-border shadow-sm space-y-5">
      {/* Topo: Título e Alternador de Escala (Trabalho vs Folga) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-coffee flex items-center gap-2">
            <Clock className="w-4 h-4 text-terracotta" />
            Meta Diária de Estudos
          </h2>
          <p className="text-xs text-coffee-muted">
            {dayType === 'trabalho'
              ? 'Escala 7x1: foco antes do trabalho (14h-22h) e pós-treino.'
              : 'Dia livre: bloco de alta produtividade (3h a 5h de código).'}
          </p>
        </div>

        {/* Alternador Tátil Clovin */}
        <div className="inline-flex items-center bg-canvas p-1 rounded-xl border border-surface-border">
          <button
            onClick={() => setDayType('trabalho')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
              dayType === 'trabalho'
                ? 'btn-tactile'
                : 'text-coffee-muted hover:text-coffee'
            }`}
          >
            <Briefcase className="w-3.5 h-3.5" />
            Trabalho ({workTargetHours}h)
          </button>

          <button
            onClick={() => setDayType('folga')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
              dayType === 'folga'
                ? 'btn-tactile'
                : 'text-coffee-muted hover:text-coffee'
            }`}
          >
            <Sun className="w-3.5 h-3.5" />
            Folga ({offTargetHours}h)
          </button>
        </div>
      </div>

      {/* Progresso do Dia Atual */}
      <div className="bg-canvas/60 rounded-2xl p-4 border border-surface-border space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-xs text-coffee-faint font-medium">Estudado Hoje:</span>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className="text-2xl sm:text-3xl font-extrabold text-coffee font-mono tabular-nums">
                {todayHours.toFixed(1)}h
              </span>
              <span className="text-xs text-coffee-muted font-mono">
                / meta {currentTargetHours}h
              </span>
            </div>
          </div>

          <div className="flex flex-col items-end">
            {isGoalReached ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Meta Batida!
              </span>
            ) : (
              <span className="text-xs font-bold text-terracotta font-mono tabular-nums">
                Faltam {Math.max(0, currentTargetHours - todayHours).toFixed(1)}h
              </span>
            )}
            <span className="text-[11px] text-coffee-faint mt-1">
              {progressToday}% da meta de hoje
            </span>
          </div>
        </div>

        {/* Barra de Progresso do Dia */}
        <div className="w-full h-2.5 bg-surface-muted rounded-full overflow-hidden border border-surface-border">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              isGoalReached
                ? 'bg-emerald-600'
                : 'bg-gradient-to-r from-[#C85A17] to-[#8E3608]'
            }`}
            style={{ width: `${Math.max(3, progressToday)}%` }}
          />
        </div>
      </div>

      {/* Linha Inferior: Próximo Tópico Prioritário & Total Acumulado */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
        {/* Próximo Tópico */}
        <div
          onClick={onNavigateToTrilha}
          className="interactive-card bg-surface-muted/60 hover:bg-surface-muted p-3.5 rounded-xl border border-surface-border cursor-pointer flex items-center justify-between gap-3"
        >
          <div className="space-y-0.5 min-w-0">
            <span className="text-[10px] font-bold text-terracotta uppercase tracking-wider">
              Próximo Foco / Aula:
            </span>
            <p className="text-xs sm:text-sm font-bold text-coffee line-clamp-1 sm:line-clamp-2 leading-snug">
              {priorityTopic}
            </p>
          </div>
          <ArrowRight className="w-4 h-4 text-coffee-muted flex-shrink-0" />
        </div>

        {/* Total Acumulado & Botão Registrar */}
        <div className="flex items-center justify-between bg-surface-muted/60 p-3.5 rounded-xl border border-surface-border">
          <div>
            <span className="text-[10px] font-bold text-coffee-faint uppercase tracking-wider">
              Horas Acumuladas:
            </span>
            <div className="text-base sm:text-lg font-mono font-bold text-coffee tabular-nums">
              {totalAccumulatedHours.toFixed(1)} horas
            </div>
          </div>

          <button
            onClick={onOpenRegisterModal}
            className="btn-tactile px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            Lançar Horas
          </button>
        </div>
      </div>
    </div>
  );
}
