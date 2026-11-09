'use client';

import React, { useState, useMemo } from 'react';
import { StudyDayRecord } from '@/types';
import {
  BarChart3,
  TrendingUp,
  TrendingDown,
  Calendar,
  Sparkles,
  Flame,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
} from 'lucide-react';

export type ChartRange = '7d' | '30d' | '12w';

interface GraficoDistribuicaoHorasProps {
  history: StudyDayRecord[];
  workTargetHours?: number; // default: 2
  offTargetHours?: number; // default: 4
  onStartPomodoro?: () => void;
}

interface BarItem {
  id: string;
  dateStr: string;
  fullDateLabel: string;
  dayLabel: string;
  shortDate: string;
  initial: string;
  hours: number;
  isToday: boolean;
  isWeekend: boolean;
  targetHours: number;
  dayType: 'trabalho' | 'folga';
  rating?: number | null;
  topics?: string[];
  notes?: string | null;
}

// Formatação humanizada: 1.5 -> 1h30, 2.0 -> 2h00, 0.2 -> 12m
function formatHoursToHuman(hours: number): string {
  if (hours <= 0) return '0h';
  const h = Math.floor(hours);
  const m = Math.round((hours - h) * 60);
  if (m === 0) return `${h}h00`;
  if (h === 0) return `${m}m`;
  return `${h}h${m.toString().padStart(2, '0')}`;
}

export function GraficoDistribuicaoHoras({
  history,
  workTargetHours = 2.0,
  offTargetHours = 4.0,
  onStartPomodoro,
}: GraficoDistribuicaoHorasProps) {
  const [range, setRange] = useState<ChartRange>('7d');
  const [showAverage, setShowAverage] = useState(false);
  const [selectedBarIndex, setSelectedBarIndex] = useState<number | null>(null);

  // Mapeamento de registros por data (YYYY-MM-DD)
  const historyByDate = useMemo(() => {
    const map = new Map<string, StudyDayRecord[]>();
    for (const record of history) {
      if (!record.date) continue;
      const list = map.get(record.date) || [];
      list.push(record);
      map.set(record.date, list);
    }
    return map;
  }, [history]);

  // Data de hoje no fuso local
  const today = useMemo(() => new Date(), []);
  const todayStr = useMemo(() => {
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }, [today]);

  const dayNamesShort = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  const dayInitials = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
  const dayNamesFull = [
    'Domingo',
    'Segunda-feira',
    'Terça-feira',
    'Quarta-feira',
    'Quinta-feira',
    'Sexta-feira',
    'Sábado',
  ];

  // =========================================================================
  // GERAÇÃO DOS DADOS DO PERÍODO ATUAL
  // =========================================================================
  const { currentBars, previousPeriodTotal } = useMemo(() => {
    const bars: BarItem[] = [];
    let prevTotal = 0;

    if (range === '7d') {
      // 7 Dias (terminando hoje)
      for (let i = 6; i >= 0; i--) {
        const d = new Date(today);
        d.setDate(today.getDate() - i);
        const yyyy = d.getFullYear();
        const mm = String(d.getMonth() + 1).padStart(2, '0');
        const dd = String(d.getDate()).padStart(2, '0');
        const dStr = `${yyyy}-${mm}-${dd}`;

        const dayRecords = historyByDate.get(dStr) || [];
        const totalHours = Number(
          dayRecords.reduce((acc, r) => acc + (r.hours || 0), 0).toFixed(1)
        );

        const isWeekend = d.getDay() === 0 || d.getDay() === 6;
        const mainRecord = dayRecords[0];
        const dayType = mainRecord?.dayType || (isWeekend ? 'folga' : 'trabalho');
        const targetHours = dayType === 'folga' ? offTargetHours : workTargetHours;

        bars.push({
          id: `7d-${dStr}`,
          dateStr: dStr,
          fullDateLabel: `${dayNamesFull[d.getDay()]}, ${dd}/${mm}/${yyyy}`,
          dayLabel: dayNamesShort[d.getDay()],
          shortDate: `${dd}/${mm}`,
          initial: dayInitials[d.getDay()],
          hours: totalHours,
          isToday: dStr === todayStr,
          isWeekend,
          targetHours,
          dayType,
          rating: mainRecord?.rating,
          topics: dayRecords.flatMap((r) => r.topics || []).filter(Boolean),
          notes: dayRecords.map((r) => r.notes).filter(Boolean).join(' • ') || null,
        });
      }

      // Período anterior de 7 dias (dias -13 até -7)
      for (let i = 13; i >= 7; i--) {
        const d = new Date(today);
        d.setDate(today.getDate() - i);
        const yyyy = d.getFullYear();
        const mm = String(d.getMonth() + 1).padStart(2, '0');
        const dd = String(d.getDate()).padStart(2, '0');
        const dStr = `${yyyy}-${mm}-${dd}`;
        const dayRecords = historyByDate.get(dStr) || [];
        prevTotal += dayRecords.reduce((acc, r) => acc + (r.hours || 0), 0);
      }
    } else if (range === '30d') {
      // 30 Dias (terminando hoje)
      for (let i = 29; i >= 0; i--) {
        const d = new Date(today);
        d.setDate(today.getDate() - i);
        const yyyy = d.getFullYear();
        const mm = String(d.getMonth() + 1).padStart(2, '0');
        const dd = String(d.getDate()).padStart(2, '0');
        const dStr = `${yyyy}-${mm}-${dd}`;

        const dayRecords = historyByDate.get(dStr) || [];
        const totalHours = Number(
          dayRecords.reduce((acc, r) => acc + (r.hours || 0), 0).toFixed(1)
        );

        const isWeekend = d.getDay() === 0 || d.getDay() === 6;
        const mainRecord = dayRecords[0];
        const dayType = mainRecord?.dayType || (isWeekend ? 'folga' : 'trabalho');
        const targetHours = dayType === 'folga' ? offTargetHours : workTargetHours;

        bars.push({
          id: `30d-${dStr}`,
          dateStr: dStr,
          fullDateLabel: `${dayNamesFull[d.getDay()]}, ${dd}/${mm}/${yyyy}`,
          dayLabel: `${dd}/${mm}`,
          shortDate: `${dd}/${mm}`,
          initial: dayInitials[d.getDay()],
          hours: totalHours,
          isToday: dStr === todayStr,
          isWeekend,
          targetHours,
          dayType,
          rating: mainRecord?.rating,
          topics: dayRecords.flatMap((r) => r.topics || []).filter(Boolean),
          notes: dayRecords.map((r) => r.notes).filter(Boolean).join(' • ') || null,
        });
      }

      // 30 dias anteriores
      for (let i = 59; i >= 30; i--) {
        const d = new Date(today);
        d.setDate(today.getDate() - i);
        const yyyy = d.getFullYear();
        const mm = String(d.getMonth() + 1).padStart(2, '0');
        const dd = String(d.getDate()).padStart(2, '0');
        const dStr = `${yyyy}-${mm}-${dd}`;
        const dayRecords = historyByDate.get(dStr) || [];
        prevTotal += dayRecords.reduce((acc, r) => acc + (r.hours || 0), 0);
      }
    } else {
      // 12 Semanas (agrupadas de segunda a domingo)
      for (let i = 11; i >= 0; i--) {
        const endOfWeek = new Date(today);
        endOfWeek.setDate(today.getDate() - i * 7);
        const startOfWeek = new Date(endOfWeek);
        startOfWeek.setDate(endOfWeek.getDate() - 6);

        const startStr = startOfWeek.toISOString().slice(0, 10);
        const endStr = endOfWeek.toISOString().slice(0, 10);

        let weekHours = 0;
        const weekRecords: StudyDayRecord[] = [];

        for (const [date, recs] of historyByDate.entries()) {
          if (date >= startStr && date <= endStr) {
            weekHours += recs.reduce((acc, r) => acc + (r.hours || 0), 0);
            weekRecords.push(...recs);
          }
        }

        const label = i === 0 ? 'Atual' : `Sem -${i}`;
        const sub = `${startStr.slice(8, 10)}/${startStr.slice(5, 7)}`;
        const weekTarget = workTargetHours * 5 + offTargetHours * 2; // meta semanal padrão

        bars.push({
          id: `12w-${i}`,
          dateStr: `${startStr} a ${endStr}`,
          fullDateLabel: `Semana ${startStr.slice(8, 10)}/${startStr.slice(5, 7)} a ${endStr.slice(8, 10)}/${endStr.slice(5, 7)}`,
          dayLabel: label,
          shortDate: sub,
          initial: `S${12 - i}`,
          hours: Number(weekHours.toFixed(1)),
          isToday: i === 0,
          isWeekend: false,
          targetHours: weekTarget,
          dayType: 'trabalho',
          topics: weekRecords.flatMap((r) => r.topics || []).filter(Boolean),
          notes: null,
        });
      }

      // 12 semanas anteriores (i: 23 a 12)
      for (let i = 23; i >= 12; i--) {
        const endOfWeek = new Date(today);
        endOfWeek.setDate(today.getDate() - i * 7);
        const startOfWeek = new Date(endOfWeek);
        startOfWeek.setDate(endOfWeek.getDate() - 6);
        const startStr = startOfWeek.toISOString().slice(0, 10);
        const endStr = endOfWeek.toISOString().slice(0, 10);

        for (const [date, recs] of historyByDate.entries()) {
          if (date >= startStr && date <= endStr) {
            prevTotal += recs.reduce((acc, r) => acc + (r.hours || 0), 0);
          }
        }
      }
    }

    return {
      currentBars: bars,
      previousPeriodTotal: Number(prevTotal.toFixed(1)),
    };
  }, [range, historyByDate, today, todayStr, workTargetHours, offTargetHours]);

  // =========================================================================
  // MINI-MÉTRICAS DE RESUMO
  // =========================================================================
  const totalPeriodHours = useMemo(() => {
    return Number(currentBars.reduce((acc, b) => acc + b.hours, 0).toFixed(1));
  }, [currentBars]);

  const daysWithStudyCount = useMemo(() => {
    return currentBars.filter((b) => b.hours > 0).length;
  }, [currentBars]);

  const avgHoursPerStudiedDay = useMemo(() => {
    if (daysWithStudyCount === 0) return 0;
    return Number((totalPeriodHours / daysWithStudyCount).toFixed(1));
  }, [totalPeriodHours, daysWithStudyCount]);

  const bestDay = useMemo(() => {
    let top: BarItem | null = null;
    for (const b of currentBars) {
      if (!top || b.hours > top.hours) {
        top = b;
      }
    }
    return top && top.hours > 0 ? top : null;
  }, [currentBars]);

  // Variação percentual vs período anterior
  const diffPercent = useMemo(() => {
    if (previousPeriodTotal === 0) {
      return totalPeriodHours > 0 ? 100 : 0;
    }
    const diff = ((totalPeriodHours - previousPeriodTotal) / previousPeriodTotal) * 100;
    return Math.round(diff);
  }, [totalPeriodHours, previousPeriodTotal]);

  // Meta de referência para o gráfico
  const referenceTargetHours = range === '12w' ? workTargetHours * 5 + offTargetHours * 2 : workTargetHours;

  // Escala máxima do eixo Y
  const maxBarValue = Math.max(...currentBars.map((b) => b.hours), 0);
  const chartMaxY = useMemo(() => {
    const highest = Math.max(referenceTargetHours, maxBarValue);
    if (highest <= 2) return 4;
    if (highest <= 4) return 6;
    if (highest <= 6) return 8;
    return Math.ceil(highest * 1.25);
  }, [referenceTargetHours, maxBarValue]);

  // Marcações do eixo Y (3 a 4 linhas)
  const yTicks = useMemo(() => {
    const step = chartMaxY / 4;
    return [0, step * 1, step * 2, step * 3, chartMaxY].map((v) => Number(v.toFixed(1)));
  }, [chartMaxY]);

  // Dimensões do SVG
  const svgWidth = 680;
  const svgHeight = 250;
  const padLeft = 44;
  const padRight = 62;
  const padTop = 32;
  const padBottom = 44;
  const graphWidth = svgWidth - padLeft - padRight;
  const graphHeight = svgHeight - padTop - padBottom;

  const getYCoord = (val: number) => {
    return padTop + graphHeight - (val / chartMaxY) * graphHeight;
  };

  const slotWidth = graphWidth / currentBars.length;
  // Largura da barra mais larga no mobile e em 7d para facilidade de toque tátil
  const barWidth = range === '7d'
    ? Math.min(46, slotWidth * 0.58)
    : range === '12w'
    ? Math.min(32, slotWidth * 0.55)
    : Math.min(12, slotWidth * 0.70);

  const metaYCoord = getYCoord(referenceTargetHours);
  const averageYCoord = getYCoord(avgHoursPerStudiedDay);

  // Dia selecionado por padrão: HOJE (ou último dia do período)
  const defaultSelectedIndex = useMemo(() => {
    const idx = currentBars.findIndex((b) => b.isToday);
    return idx !== -1 ? idx : (currentBars.length > 0 ? currentBars.length - 1 : null);
  }, [currentBars]);

  const activeIndex = selectedBarIndex !== null && selectedBarIndex < currentBars.length
    ? selectedBarIndex
    : defaultSelectedIndex;

  const activeHoveredBar = activeIndex !== null ? currentBars[activeIndex] : null;

  return (
    <div className="bg-card rounded-3xl p-5 sm:p-7 border border-surface-border shadow-sm space-y-6">
      {/* =========================================================================
          CABEÇALHO COM TÍTULO & SELETOR SEGMENTADO TÁTIL
          ========================================================================= */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-surface-border/60 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-terracotta/10 text-terracotta flex items-center justify-center">
              <BarChart3 className="w-4 h-4" />
            </div>
            <h3 className="text-base sm:text-lg font-bold text-coffee">
              Distribuição de Horas de Estudo
            </h3>
          </div>
          <p className="text-xs text-coffee-muted mt-0.5">
            Acompanhe a constância das suas horas diárias e a evolução rumo à meta.
          </p>
        </div>

        {/* Controles: Toggle de Média Móvel + Seletor Segmentado */}
        <div className="flex flex-wrap items-center gap-2.5 self-start lg:self-center">
          {/* Botão Toggle Média Móvel */}
          <button
            onClick={() => setShowAverage(!showAverage)}
            className={`btn-secondary-tactile px-2.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
              showAverage
                ? 'bg-accent/10 border-accent text-accent'
                : 'text-coffee-muted hover:text-coffee'
            }`}
            title="Alternar exibição da linha de média"
          >
            {showAverage ? <Eye size={13} className="text-accent" /> : <EyeOff size={13} />}
            <span className="hidden sm:inline">Média Móvel</span>
          </button>

          {/* Seletor Segmentado Tátil: [7 dias | 30 dias | 12 semanas] */}
          <div
            className="inline-flex items-center bg-canvas p-1 rounded-2xl border border-coffee/10 gap-1"
            role="tablist"
            aria-label="Período de visualização do gráfico"
          >
            <button
              onClick={() => {
                setRange('7d');
                setSelectedBarIndex(null);
              }}
              role="tab"
              aria-selected={range === '7d'}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                range === '7d' ? 'btn-tactile text-white' : 'btn-secondary-tactile text-coffee'
              }`}
            >
              7 dias
            </button>

            <button
              onClick={() => {
                setRange('30d');
                setSelectedBarIndex(null);
              }}
              role="tab"
              aria-selected={range === '30d'}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                range === '30d' ? 'btn-tactile text-white' : 'btn-secondary-tactile text-coffee'
              }`}
            >
              30 dias
            </button>

            <button
              onClick={() => {
                setRange('12w');
                setSelectedBarIndex(null);
              }}
              role="tab"
              aria-selected={range === '12w'}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                range === '12w' ? 'btn-tactile text-white' : 'btn-secondary-tactile text-coffee'
              }`}
            >
              12 semanas
            </button>
          </div>
        </div>
      </div>

      {/* =========================================================================
          LINHA DE RESUMO EM 3 MINI-MÉTRICAS (OU ESTADO VAZIO LIMPO)
          ========================================================================= */}
      {totalPeriodHours > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* Métrica 1: Total no Período + Variação */}
          <div className="bg-canvas/70 p-3.5 sm:p-4 rounded-2xl border border-surface-border flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs text-coffee-muted mb-1">
              <span className="font-medium flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-terracotta" />
                Total no período
              </span>

              {/* Indicador de Variação vs período anterior */}
              <span
                className={`inline-flex items-center gap-0.5 text-[11px] font-mono font-bold px-1.5 py-0.5 rounded-md ${
                  diffPercent > 0
                    ? 'bg-emerald-500/10 text-emerald-800 border border-emerald-500/20'
                    : diffPercent < 0
                    ? 'bg-rose-500/10 text-rose-800 border border-rose-500/20'
                    : 'bg-stone/10 text-coffee-muted'
                }`}
                title="Comparado ao período imediatamente anterior"
              >
                {diffPercent > 0 ? (
                  <TrendingUp size={12} className="text-emerald-700" />
                ) : diffPercent < 0 ? (
                  <TrendingDown size={12} className="text-rose-700" />
                ) : null}
                {diffPercent > 0 ? `+${diffPercent}%` : `${diffPercent}%`}
              </span>
            </div>

            <div className="flex items-baseline gap-2">
              <span className="text-2xl sm:text-3xl font-bold text-[#1F140E] font-mono tabular-nums">
                {formatHoursToHuman(totalPeriodHours)}
              </span>
              <span className="text-xs text-coffee-muted">
                ({totalPeriodHours.toFixed(1)}h)
              </span>
            </div>

            <span className="text-[11px] text-coffee-muted mt-1 block">
              vs. {previousPeriodTotal.toFixed(1)}h no anterior
            </span>
          </div>

          {/* Métrica 2: Média por Dia Estudado */}
          <div className="bg-canvas/70 p-3.5 sm:p-4 rounded-2xl border border-surface-border flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs text-coffee-muted mb-1">
              <span className="font-medium flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-terracotta" />
                Média por dia ativo
              </span>
              <span className="text-[11px] font-mono font-medium text-coffee-muted">
                {daysWithStudyCount} {range === '12w' ? 'semanas' : 'dias'} ativos
              </span>
            </div>

            <div className="flex items-baseline gap-2">
              <span className="text-2xl sm:text-3xl font-bold text-terracotta font-mono tabular-nums">
                {avgHoursPerStudiedDay.toFixed(1)}h
              </span>
              <span className="text-xs text-coffee-muted">/ dia de foco</span>
            </div>

            <span className="text-[11px] text-coffee-muted mt-1 block">
              Meta diária: {referenceTargetHours}h / dia
            </span>
          </div>

          {/* Métrica 3: Melhor Dia */}
          <div className="bg-canvas/70 p-3.5 sm:p-4 rounded-2xl border border-surface-border flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs text-coffee-muted mb-1">
              <span className="font-medium flex items-center gap-1.5">
                <Flame className="w-3.5 h-3.5 text-amber-600" />
                Melhor desempenho
              </span>
              {bestDay && (
                <span className="text-[10px] font-semibold text-emerald-800 bg-emerald-100 px-1.5 py-0.5 rounded-md">
                  Pico
                </span>
              )}
            </div>

            <div className="flex items-baseline gap-2">
              <span className="text-xl sm:text-2xl font-bold text-[#1F140E] font-mono tabular-nums truncate">
                {bestDay ? formatHoursToHuman(bestDay.hours) : '--'}
              </span>
              {bestDay && (
                <span className="text-xs font-bold text-terracotta truncate">
                  {bestDay.dayLabel}
                </span>
              )}
            </div>

            <span className="text-[11px] text-coffee-muted mt-1 block truncate">
              {bestDay ? bestDay.fullDateLabel : 'Nenhum registro ainda'}
            </span>
          </div>
        </div>
      ) : (
        <div className="bg-card p-6 sm:p-8 rounded-2xl border border-surface-border text-center space-y-3 shadow-xs">
          <p className="text-xs sm:text-sm font-medium text-coffee">
            {range === '7d'
              ? 'Sem estudos nos últimos 7 dias. Comece com um Pomodoro de 30 min.'
              : 'Sem estudos registrados neste período. Comece com um Pomodoro de 30 min.'}
          </p>
          {onStartPomodoro && (
            <button
              onClick={onStartPomodoro}
              className="btn-tactile px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Clock size={14} />
              Iniciar Pomodoro de 30 min
            </button>
          )}
        </div>
      )}

      {/* =========================================================================
          GRÁFICO SVG RESPONSIVO (SEM TUBO CINZA, BARRAS LARGAS, LINHA DE META)
          ========================================================================= */}
      <div className="relative bg-canvas/60 rounded-3xl p-3 sm:p-5 border border-surface-border select-none min-h-[220px]">
        {/* SVG Nativo */}
        <div className="w-full overflow-hidden">
          <svg
            viewBox={`0 0 ${svgWidth} ${svgHeight}`}
            className="w-full h-56 sm:h-64 min-h-[220px] overflow-visible"
            role="img"
            aria-label={`Gráfico de distribuição de horas de estudo no período de ${range}`}
          >
            {/* Definições de Estilo & Animações */}
            <defs>
              <linearGradient id="barGlowToday" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#C85A17" />
                <stop offset="100%" stopColor="#8E3608" />
              </linearGradient>
            </defs>

            {/* Linhas de Grade Horizontais Suaves & Eixo Y */}
            {yTicks.map((tickVal) => {
              const y = getYCoord(tickVal);
              return (
                <g key={`ytick-${tickVal}`}>
                  <line
                    x1={padLeft}
                    y1={y}
                    x2={svgWidth - padRight}
                    y2={y}
                    stroke="#E2D7CB"
                    strokeDasharray="4 4"
                    strokeWidth="1"
                  />
                  <text
                    x={padLeft - 8}
                    y={y + 3.5}
                    textAnchor="end"
                    className="font-mono text-[10px] fill-[#8D7B70] select-none"
                  >
                    {tickVal}h
                  </text>
                </g>
              );
            })}

            {/* Linha Tracejada de Meta Diária com Rótulo à Direita */}
            <g>
              <line
                x1={padLeft}
                y1={metaYCoord}
                x2={svgWidth - padRight}
                y2={metaYCoord}
                stroke="#C85A17"
                strokeDasharray="5 4"
                strokeWidth="1.5"
                opacity="0.85"
              />
              <rect
                x={svgWidth - padRight + 4}
                y={metaYCoord - 9}
                width={52}
                height={18}
                rx="4"
                fill="#FAF6F0"
                stroke="#C85A17"
                strokeWidth="1"
                opacity="0.9"
              />
              <text
                x={svgWidth - padRight + 30}
                y={metaYCoord + 3}
                textAnchor="middle"
                className="font-mono font-bold text-[9px] fill-[#C85A17] select-none"
              >
                Meta {referenceTargetHours}h
              </text>
            </g>

            {/* Linha de Média Móvel (Opcional) */}
            {showAverage && avgHoursPerStudiedDay > 0 && (
              <g>
                <line
                  x1={padLeft}
                  y1={averageYCoord}
                  x2={svgWidth - padRight}
                  y2={averageYCoord}
                  stroke="#8E3608"
                  strokeDasharray="3 3"
                  strokeWidth="1.5"
                  opacity="0.9"
                />
                <text
                  x={svgWidth - padRight + 6}
                  y={averageYCoord - 4}
                  className="font-mono font-bold text-[9px] fill-[#8E3608] select-none"
                >
                  Méd {avgHoursPerStudiedDay}h
                </text>
              </g>
            )}

            {/* Barras do Gráfico (Sem o tubo cinza atrás) */}
            {currentBars.map((bar, idx) => {
              const xSlot = padLeft + idx * slotWidth;
              const xBar = xSlot + (slotWidth - barWidth) / 2;
              const hasHours = bar.hours > 0;
              const isGoalMet = bar.hours >= bar.targetHours;
              const isActive = activeIndex === idx;

              // Altura da barra: se 0h, desenha um traço fino cinza na base (2.5px)
              const barHeight = hasHours
                ? Math.max(8, (bar.hours / chartMaxY) * graphHeight)
                : 2.5;
              const yBar = padTop + graphHeight - barHeight;

              // Cor da barra
              let fillColor = '#D5C5B5'; // Sem estudo: traço fino cinza
              if (hasHours) {
                fillColor = isGoalMet ? '#C85A17' : '#E3A27A'; // Terracota sólido vs claro
              }

              return (
                <g
                  key={bar.id}
                  className="cursor-pointer transition-all"
                  onMouseEnter={() => setSelectedBarIndex(idx)}
                  onTouchStart={() => setSelectedBarIndex(idx)}
                  onClick={() => setSelectedBarIndex(idx)}
                >
                  {/* Área invisível mais larga para facilitar toque/hover no mobile */}
                  <rect
                    x={xSlot}
                    y={padTop}
                    width={slotWidth}
                    height={graphHeight + padBottom}
                    fill="transparent"
                  />

                  {/* Valor Acima da Barra (Formato 1h30 / 4h00) */}
                  {range !== '30d' && (
                    <text
                      x={xBar + barWidth / 2}
                      y={Math.max(padTop - 8, yBar - 6)}
                      textAnchor="middle"
                      className={`font-mono text-[11px] tabular-nums select-none transition-all ${
                        bar.isToday
                          ? 'font-bold fill-[#C85A17]'
                          : isActive
                          ? 'font-bold fill-[#1F140E]'
                          : hasHours
                          ? 'fill-[#5C453B]'
                          : 'fill-[#C0B2A3]'
                      }`}
                    >
                      {hasHours ? formatHoursToHuman(bar.hours) : '-'}
                    </text>
                  )}

                  {/* A Barra SVG: cantos arredondados no topo, sem tubo cinza */}
                  <rect
                    x={xBar}
                    y={yBar}
                    width={barWidth}
                    height={barHeight}
                    rx={hasHours ? 4 : 1}
                    ry={hasHours ? 4 : 1}
                    fill={fillColor}
                    stroke={
                      bar.isToday
                        ? '#8E3608'
                        : isActive
                        ? '#1F140E'
                        : 'none'
                    }
                    strokeWidth={bar.isToday || isActive ? 1.5 : 0}
                    className="transition-all duration-300 ease-out"
                    style={{
                      transformOrigin: 'bottom',
                      filter: bar.isToday ? 'drop-shadow(0 2px 4px rgba(200,90,23,0.25))' : undefined,
                    }}
                  />

                  {/* Rótulo Eixo X: Inicial do Dia em 7d (S T Q Q S S D) em 11-12px */}
                  <text
                    x={xBar + barWidth / 2}
                    y={padTop + graphHeight + 16}
                    textAnchor="middle"
                    className={`font-bold select-none transition-all ${
                      bar.isToday
                        ? 'font-extrabold fill-[#C85A17] text-[12px]'
                        : isActive
                        ? 'font-extrabold fill-[#1F140E] text-[12px]'
                        : bar.isWeekend
                        ? 'fill-[#8D7B70] text-[11px]'
                        : 'fill-[#1F140E] text-[11px]'
                    }`}
                  >
                    {/* Em 30d mostra a data, em 12w o rótulo da semana, em 7d a inicial do dia (S T Q Q S S D) */}
                    {range === '30d'
                      ? (idx % 5 === 0 ? bar.shortDate : '')
                      : range === '12w'
                      ? bar.dayLabel
                      : bar.initial}
                  </text>

                  {/* Rótulo Eixo X: Data Curta / Sublabel */}
                  {range === '7d' && (
                    <text
                      x={xBar + barWidth / 2}
                      y={padTop + graphHeight + 29}
                      textAnchor="middle"
                      className={`font-mono text-[9px] select-none ${
                        bar.isToday
                          ? 'font-bold fill-[#C85A17]'
                          : 'fill-[#8D7B70]'
                      }`}
                    >
                      {bar.isToday ? 'Hoje' : bar.shortDate}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>

        {/* =========================================================================
            TOOLTIP INTERATIVO FLUTUANTE (AO TOCAR OU PASSAR O MOUSE)
            ========================================================================= */}
        {activeHoveredBar && (
          <div className="mt-3 p-3.5 bg-card rounded-2xl border border-surface-border shadow-tactile animate-in fade-in slide-in-from-top-1 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Calendar size={14} className="text-terracotta" />
                <span className="font-bold text-xs text-coffee">
                  {activeHoveredBar.fullDateLabel}
                </span>
                {activeHoveredBar.isToday && (
                  <span className="px-1.5 py-0.2 bg-terracotta/10 text-terracotta text-[10px] font-extrabold rounded-md border border-terracotta/20">
                    Hoje
                  </span>
                )}
                <span className="text-[11px] text-coffee-muted">
                  ({activeHoveredBar.dayType === 'folga' ? 'Dia de Folga' : 'Dia de Trabalho'})
                </span>
              </div>

              {activeHoveredBar.topics && activeHoveredBar.topics.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                  <span className="text-[11px] text-coffee-muted font-medium">Tópicos:</span>
                  {activeHoveredBar.topics.slice(0, 3).map((topic, tIdx) => (
                    <span
                      key={tIdx}
                      className="px-2 py-0.5 bg-canvas rounded-lg text-[10px] font-semibold text-coffee border border-surface-border"
                    >
                      {topic}
                    </span>
                  ))}
                  {activeHoveredBar.topics.length > 3 && (
                    <span className="text-[10px] text-coffee-faint">
                      +{activeHoveredBar.topics.length - 3}
                    </span>
                  )}
                </div>
              )}

              {activeHoveredBar.notes && (
                <p className="text-[11px] text-coffee-muted italic line-clamp-1">
                  &ldquo;{activeHoveredBar.notes}&rdquo;
                </p>
              )}
            </div>

            <div className="flex items-center gap-3 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-surface-border/60">
              {activeHoveredBar.rating && (
                <div className="text-right">
                  <span className="text-[10px] text-coffee-muted block">Produtividade</span>
                  <span className="text-xs font-bold text-amber-600">
                    ⭐ {activeHoveredBar.rating}/10
                  </span>
                </div>
              )}

              <div className="text-right">
                <span className="text-[10px] text-coffee-muted block">Horas Estudadas</span>
                <div className="flex items-center gap-1.5 justify-end">
                  <span className="font-mono font-extrabold text-base text-[#1F140E] tabular-nums">
                    {formatHoursToHuman(activeHoveredBar.hours)}
                  </span>
                  {activeHoveredBar.hours >= activeHoveredBar.targetHours ? (
                    <span title="Meta Batida">
                      <CheckCircle2 size={14} className="text-emerald-600" />
                    </span>
                  ) : null}
                </div>
              </div>
            </div>
          </div>
        )}


      </div>

      {/* Legenda Explicativa Tátil */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-coffee-muted pt-1 px-1">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-sm bg-[#C85A17]" />
            <span>Meta Batida (≥ {referenceTargetHours}h)</span>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-sm bg-[#E3A27A]" />
            <span>Abaixo da Meta</span>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="w-3 h-1 rounded-sm bg-[#D5C5B5]" />
            <span>Sem Registro</span>
          </div>
        </div>

        <div className="flex items-center gap-1 text-[11px] text-coffee-faint">
          <span>* Toque em qualquer barra para ver detalhes</span>
        </div>
      </div>

      {/* Tabela oculta para Leitores de Tela (Acessibilidade LGPD & WCAG) */}
      <table className="sr-only">
        <caption>Tabela de horas de estudo no período de {range}</caption>
        <thead>
          <tr>
            <th scope="col">Data</th>
            <th scope="col">Horas Estudadas</th>
            <th scope="col">Meta Diária</th>
            <th scope="col">Status</th>
          </tr>
        </thead>
        <tbody>
          {currentBars.map((b) => (
            <tr key={b.id}>
              <td>{b.fullDateLabel}</td>
              <td>{b.hours} horas</td>
              <td>{b.targetHours} horas</td>
              <td>{b.hours >= b.targetHours ? 'Meta Atingida' : 'Abaixo da Meta'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
