'use client';

import React from 'react';
import { PlanItem } from '@/types';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { AnimatedCounter } from './AnimatedCounter';

interface RoscaCumprimentoProps {
  period: 'dia' | 'semana' | 'mes';
  onPeriodChange: (p: 'dia' | 'semana' | 'mes') => void;
  items: PlanItem[];
  overdueCount?: number;
  onRescheduleOverdue?: () => void;
}

export function RoscaCumprimento({
  period,
  onPeriodChange,
  items,
  overdueCount = 0,
  onRescheduleOverdue,
}: RoscaCumprimentoProps) {
  const total = items.length;
  const concluidos = items.filter((i) => i.status === 'concluido').length;
  const emAndamento = items.filter((i) => i.status === 'em_andamento').length;
  const pendentes = total - concluidos - emAndamento;

  const pctConcluido = total > 0 ? Math.round((concluidos / total) * 100) : 0;
  const pctEmAndamento = total > 0 ? Math.round((emAndamento / total) * 100) : 0;
  const pctPendente = total > 0 ? 100 - pctConcluido - pctEmAndamento : 0;

  // Dimensões do Donut SVG
  const size = 130;
  const strokeWidth = 14;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const strokeDashConcluido = (pctConcluido / 100) * circumference;
  const strokeDashEmAndamento = (pctEmAndamento / 100) * circumference;
  const strokeDashPendente = (pctPendente / 100) * circumference;

  const offsetConcluido = 0;
  const offsetEmAndamento = -strokeDashConcluido;
  const offsetPendente = -(strokeDashConcluido + strokeDashEmAndamento);

  return (
    <div className="bg-[#FAF7F2] border border-[#E8E1D7] rounded-3xl p-5 sm:p-6 space-y-4 shadow-xs relative overflow-hidden transition-all">
      {/* Decoração sutil de calor de linho/terracota no canto */}
      <div className="absolute top-0 right-0 w-36 h-36 bg-gradient-to-bl from-[#C85A17]/[0.045] to-transparent rounded-bl-full pointer-events-none" />
      {/* Seletor de Período */}
      <div className="flex items-center justify-between gap-2 border-b border-[#E8E1D7]/80 pb-3">
        <h3 className="text-xs font-bold text-[#8D7B70] uppercase tracking-wider">
          Cumprimento do Plano
        </h3>

        <div className="inline-flex items-center bg-[#EDE7DD] p-0.5 rounded-lg text-[11px] font-bold">
          {(['dia', 'semana', 'mes'] as const).map((p) => {
            const labelMap = { dia: 'Dia', semana: 'Semana', mes: 'Mês' };
            const isActive = period === p;
            return (
              <button
                key={p}
                type="button"
                onClick={() => onPeriodChange(p)}
                className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                  isActive
                    ? 'bg-white text-[#1F140E] shadow-2xs font-extrabold'
                    : 'text-[#6B5A50] hover:text-[#1F140E]'
                }`}
              >
                {labelMap[p]}
              </button>
            );
          })}
        </div>
      </div>

      {total > 0 ? (
        <div className="flex flex-col sm:flex-row items-center gap-5 sm:gap-6 pt-1">
          {/* Gráfico Donut SVG */}
          <div className="relative shrink-0 flex items-center justify-center">
            <svg
              width={size}
              height={size}
              viewBox={`0 0 ${size} ${size}`}
              className="transform -rotate-90"
            >
              {/* Círculo de fundo */}
              <circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke="#EAE3D8"
                strokeWidth={strokeWidth}
              />

              {/* Segmento Concluído */}
              {pctConcluido > 0 && (
                <circle
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  fill="none"
                  stroke="#2E7D32"
                  strokeWidth={strokeWidth}
                  strokeDasharray={`${strokeDashConcluido} ${circumference}`}
                  strokeDashoffset={offsetConcluido}
                  strokeLinecap="round"
                  className="transition-all duration-400 ease-out"
                />
              )}

              {/* Segmento Em Andamento */}
              {pctEmAndamento > 0 && (
                <circle
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  fill="none"
                  stroke="#C85A17"
                  strokeWidth={strokeWidth}
                  strokeDasharray={`${strokeDashEmAndamento} ${circumference}`}
                  strokeDashoffset={offsetEmAndamento}
                  strokeLinecap="round"
                  className="transition-all duration-400 ease-out"
                />
              )}

              {/* Segmento Pendente */}
              {pctPendente > 0 && (
                <circle
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  fill="none"
                  stroke="#DDD5C8"
                  strokeWidth={strokeWidth}
                  strokeDasharray={`${strokeDashPendente} ${circumference}`}
                  strokeDashoffset={offsetPendente}
                  strokeLinecap="round"
                  className="transition-all duration-400 ease-out"
                />
              )}
            </svg>

            {/* Número central tabular animado */}
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="font-mono text-2xl font-extrabold text-[#1F140E] tabular-nums leading-none">
                <AnimatedCounter value={pctConcluido} suffix="%" duration={400} />
              </span>
              <span className="text-[10px] font-semibold text-[#8D7B70] uppercase tracking-wider mt-1">
                concluído
              </span>
            </div>
          </div>

          {/* Legenda com números tabulares */}
          <div className="flex-1 w-full space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#2E7D32]" />
                <span className="text-[#5C453B]">Concluídos</span>
              </div>
              <span className="font-mono font-bold text-[#1F140E] tabular-nums">
                {concluidos} ({pctConcluido}%)
              </span>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#C85A17]" />
                <span className="text-[#5C453B]">Em andamento</span>
              </div>
              <span className="font-mono font-bold text-[#1F140E] tabular-nums">
                {emAndamento} ({pctEmAndamento}%)
              </span>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#DDD5C8]" />
                <span className="text-[#5C453B]">Pendentes</span>
              </div>
              <span className="font-mono font-bold text-[#1F140E] tabular-nums">
                {pendentes} ({pctPendente}%)
              </span>
            </div>

            <div className="pt-2 border-t border-[#E8E1D7]/80 flex items-center justify-between text-[11px] text-[#8D7B70]">
              <span>Total planejado no período</span>
              <span className="font-mono font-bold text-[#1F140E]">
                {total} {total === 1 ? 'item' : 'itens'}
              </span>
            </div>
          </div>
        </div>
      ) : (
        /* Estado vazio com orientação clara */
        <div className="py-4 text-center space-y-2">
          <p className="text-xs text-[#6B5A50]">
            Nenhum item planejado para este período.
          </p>
          <p className="text-[11px] text-[#8D7B70]">
            Toque em um dia no calendário para organizar suas metas de estudo.
          </p>
        </div>
      )}

      {/* Alerta de Itens Atrasados de Dias Anteriores */}
      {overdueCount > 0 && onRescheduleOverdue && (
        <div className="bg-[#FAF3E8] border border-[#E8DAC2] rounded-2xl p-3 flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <AlertCircle className="w-4 h-4 text-[#C85A17] shrink-0" />
            <span className="text-[#5A4025] font-medium truncate">
              {overdueCount} {overdueCount === 1 ? 'item atrasado' : 'itens atrasados'} de dias anteriores
            </span>
          </div>
          <button
            type="button"
            onClick={onRescheduleOverdue}
            className="btn-tactile px-3 py-1 rounded-xl text-xs font-bold shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className="w-3 h-3" />
            <span>Reagendar</span>
          </button>
        </div>
      )}
    </div>
  );
}
