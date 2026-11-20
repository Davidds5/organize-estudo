'use client';

import React, { useState } from 'react';
import {
  Play,
  Briefcase,
  Sun,
  Share2,
  AlertTriangle,
  Download,
  Flame,
  ChevronRight,
} from 'lucide-react';
import { MonthModule, StudyTask, PlanItem } from '@/types';
import { DayBarData } from '@/lib/storage';
import { BlocoHoje } from './BlocoHoje';
import { AnimatedCounter } from './AnimatedCounter';

interface InicioDashboardProps {
  priorityTask?: StudyTask;
  targetMonthData?: MonthModule;
  completedDays: number;
  totalTargetDays: number;
  remainingDays: number;
  progressPercent: number;
  todayHours: number;
  dailyWorkTargetHours: number;
  dailyOffTargetHours: number;
  currentStreak: number;
  projectedDateStr: string;
  currentMilestoneText?: string;
  last7Days: DayBarData[];
  isBackupWarning: boolean;
  onStartStudy: (task?: StudyTask) => void;
  onOpenRegisterModal: () => void;
  onNavigateToTrilha: () => void;
  onShareProgress?: () => void;
  onExportBackup: () => void;
  todayPlanItems?: PlanItem[];
  overdueItems?: PlanItem[];
  suggestedTasks?: StudyTask[];
  onTogglePlanItemStatus?: (item: PlanItem) => void;
  onRescheduleOverdue?: () => void;
  onAddSuggestedTaskToPlan?: (task: StudyTask) => void;
  onOpenAddPlanModal?: () => void;
}

export function InicioDashboard({
  priorityTask,
  targetMonthData,
  completedDays,
  totalTargetDays,
  remainingDays,
  progressPercent,
  todayHours,
  dailyWorkTargetHours,
  dailyOffTargetHours,
  currentStreak,
  projectedDateStr,
  currentMilestoneText,
  last7Days,
  isBackupWarning,
  onStartStudy,
  onOpenRegisterModal,
  onNavigateToTrilha,
  onShareProgress,
  onExportBackup,
  todayPlanItems = [],
  overdueItems = [],
  suggestedTasks = [],
  onTogglePlanItemStatus,
  onRescheduleOverdue,
  onAddSuggestedTaskToPlan,
  onOpenAddPlanModal,
}: InicioDashboardProps) {
  const [dayType, setDayType] = useState<'trabalho' | 'folga'>('trabalho');

  const activePlanItemToday = todayPlanItems.find((i) => i.status !== 'concluido');

  const targetHours = dayType === 'trabalho' ? dailyWorkTargetHours : dailyOffTargetHours;
  const isGoalReached = todayHours >= targetHours && targetHours > 0;
  const remainingToday = Math.max(0, targetHours - todayHours);
  const todayProgressPercent = targetHours > 0 ? Math.min(100, Math.round((todayHours / targetHours) * 100)) : 0;

  // Subtópicos da aula atual para texto descritivo simples
  const subtasks = priorityTask?.subtasks || [];
  const completedSubtasks = subtasks.filter((s) => s.completed).length;
  const totalSubtasks = subtasks.length;

  const progressDetailText =
    totalSubtasks > 0
      ? `${completedSubtasks} de ${totalSubtasks} tópicos concluídos`
      : priorityTask?.estimatedHours
      ? `${priorityTask.spentHours || 0}h de ${priorityTask.estimatedHours}h estimadas`
      : 'Pronto para iniciar';

  // Total acumulado nos últimos 7 dias
  const totalWeekHours = last7Days.reduce((acc, d) => acc + (d.hours || 0), 0);
  const maxDayHours = Math.max(3, ...last7Days.map((d) => d.hours || 0));

  // Régua de 6 Meses (30 dias por segmento)
  const monthSegments = [1, 2, 3, 4, 5, 6].map((m) => {
    const startDay = (m - 1) * 30;
    const daysInSegment = Math.min(30, Math.max(0, completedDays - startDay));
    const pct = Math.round((daysInSegment / 30) * 100);
    const isCompleted = daysInSegment >= 30;
    const isCurrent = completedDays > startDay && completedDays <= startDay + 30;
    return {
      monthNumber: m,
      pct,
      isCompleted,
      isCurrent,
      daysInSegment,
    };
  });

  return (
    <div className="space-y-6 sm:space-y-8 animate-fade-in">
      {/* 1. Alerta de Backup Discreto (quando necessário) */}
      {isBackupWarning && (
        <div className="bg-[#FAF3E8] border border-[#E8DAC2] rounded-2xl p-3.5 sm:p-4 flex items-center justify-between gap-3 text-[#5A4025]">
          <div className="flex items-center gap-2.5 min-w-0">
            <AlertTriangle className="w-4 h-4 text-[#C85A17] shrink-0" />
            <p className="text-xs sm:text-sm font-medium truncate">
              Faz mais de 7 dias desde o último backup dos seus estudos.
            </p>
          </div>
          <button
            onClick={onExportBackup}
            className="btn-secondary-tactile px-3 py-1.5 rounded-xl text-xs font-bold text-[#5A4025] flex items-center gap-1.5 shrink-0 bg-white cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Exportar</span>
          </button>
        </div>
      )}

      {/* Grade Assimétrica: Coluna Larga (Hero + Pulso) | Coluna Estreita (Jornada + 7 Dias) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
        {/* ===================================================================
            COLUNA DOMINANTE (Lado Esquerdo, 7 Colunas no Desktop)
            =================================================================== */}
        <div className="lg:col-span-7 space-y-5 sm:space-y-6">
          {/* HERO DOMINANTE: "Continuar de onde parou" */}
          <section
            aria-labelledby="hero-aula-heading"
            className="bg-[#FAF7F2] border border-[#E8E1D7] rounded-3xl p-6 sm:p-8 lg:p-9 shadow-xs relative overflow-hidden transition-all hover-lift animate-reveal stagger-1"
          >
            {/* Decoração sutil de calor de linho/terracota no canto */}
            <div className="absolute top-0 right-0 w-48 h-48 bg-gradient-to-bl from-[#C85A17]/[0.06] via-[#C85A17]/[0.025] to-transparent rounded-bl-full pointer-events-none" />
            <div className="absolute bottom-0 left-0 w-32 h-32 bg-gradient-to-tr from-[#A25265]/[0.02] to-transparent rounded-tr-full pointer-events-none" />

            {/* Subtítulo intencional com sublinhado suave */}
            <div className="flex items-center justify-between gap-3 mb-2">
              <span className="text-xs font-semibold text-[#8D7B70] tracking-normal inline-flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#C85A17]" />
                Continuar de onde parou
              </span>

              {targetMonthData && (
                <span className="text-xs font-medium text-[#8D7B70] bg-[#EFE9E0] px-2.5 py-0.5 rounded-md">
                  Mês {targetMonthData.month}
                </span>
              )}
            </div>

            {priorityTask ? (
              <>
                {/* Nome da Aula em Fonte Serifada com Personalidade (sem movimento para legibilidade) */}
                <h1
                  id="hero-aula-heading"
                  className="font-serif-display text-2xl sm:text-3xl lg:text-[2.15rem] font-semibold text-[#1F140E] tracking-tight leading-[1.2] mt-1 mb-2.5"
                >
                  {priorityTask.title}
                </h1>

                {/* Progresso da aula em texto simples */}
                <p className="text-xs sm:text-sm text-[#6B5A50] mb-6">
                  {progressDetailText}
                </p>

                {/* Ações: UM Botão Tátil Grande com deslocamento sutil + Link Discreto */}
                <div className="flex flex-col sm:flex-row sm:items-center gap-3.5 pt-1 border-t border-[#E8E1D7]/70">
                  <button
                    type="button"
                    onClick={() => onStartStudy(priorityTask)}
                    title="Inicia o cronômetro Pomodoro focado nesta aula"
                    className={`btn-tactile py-3.5 px-7 rounded-2xl text-base font-bold shadow-tactile flex items-center justify-center gap-2.5 cursor-pointer w-full sm:w-auto min-h-[48px] transition-transform duration-150 hover:translate-x-0.5 group ${
                      activePlanItemToday ? 'shadow-[0_4px_20px_rgba(200,90,23,0.35)]' : ''
                    }`}
                  >
                    <Play className="w-4.5 h-4.5 fill-current transition-transform duration-150 group-hover:scale-110" />
                    <span>Estudar agora</span>
                  </button>

                  <button
                    type="button"
                    onClick={onOpenRegisterModal}
                    title="Registre horas de estudo ou projetos sem precisar rodar o cronômetro"
                    className="text-xs font-semibold text-[#6B5A50] hover:text-[#C85A17] underline underline-offset-4 decoration-[#BDB0A4] hover:decoration-[#C85A17] transition-colors py-2 px-1 text-center sm:text-left cursor-pointer min-h-[44px] flex items-center justify-center sm:justify-start"
                  >
                    Lançar horas manualmente
                  </button>
                </div>
              </>
            ) : (
              /* Estado Vazio com Orientação Clara (sem paredes de zero) */
              <div className="py-2">
                <h1
                  id="hero-aula-heading"
                  className="font-serif-display text-2xl sm:text-3xl font-semibold text-[#1F140E] tracking-tight leading-tight mb-2"
                >
                  Comece pela primeira aula do Mês 1
                </h1>
                <p className="text-xs sm:text-sm text-[#6B5A50] mb-5">
                  Sua trilha de estudos está pronta para ser percorrida. Selecione uma aula no cronograma ou inicie seu primeiro bloco de foco.
                </p>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={onNavigateToTrilha}
                    className="btn-tactile py-3 px-6 rounded-2xl text-sm font-bold shadow-tactile flex items-center gap-2 cursor-pointer"
                  >
                    <span>Abrir Cronograma</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* LINHA DE PULSO DO DIA (Card tátil com relevo e toque terroso no canto) */}
          <section
            aria-labelledby="pulso-dia-heading"
            className="bg-[#FAF7F2] border border-[#E8E1D7] rounded-3xl p-5 sm:p-6 shadow-xs relative overflow-hidden space-y-3 transition-all hover-lift animate-reveal stagger-2"
          >
            {/* Decoração sutil de calor de linho/terracota no canto */}
            <div className="absolute top-0 right-0 w-36 h-36 bg-gradient-to-bl from-[#C85A17]/[0.045] to-transparent rounded-bl-full pointer-events-none" />
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
              <div className="flex items-center gap-2 flex-wrap">
                <span id="pulso-dia-heading" className="font-semibold text-[#1F140E]">
                  Pulso de hoje
                </span>
                <span className="text-[#8D7B70]">·</span>
                <span className="text-[#5C453B]">
                  {todayHours > 0 ? (
                    isGoalReached ? (
                      <span className="font-bold text-emerald-800">
                        <AnimatedCounter value={todayHours} decimals={1} suffix="h" /> de {targetHours}h batidas!
                      </span>
                    ) : (
                      <span>
                        <strong className="text-[#1F140E] tabular-nums font-mono">
                          <AnimatedCounter value={todayHours} decimals={1} suffix="h" />
                        </strong>{' '}
                        de {targetHours}h · Falta {remainingToday.toFixed(1)}h para a meta
                      </span>
                    )
                  ) : (
                    <span>Nada registrado hoje ainda (meta: {targetHours}h)</span>
                  )}
                </span>
              </div>

              {/* Alternador de Trabalho vs Folga Compacto */}
              <div className="inline-flex items-center bg-[#EDE7DD] p-0.5 rounded-lg self-start sm:self-auto">
                <button
                  type="button"
                  onClick={() => setDayType('trabalho')}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-all flex items-center gap-1 cursor-pointer min-h-[32px] press ${
                    dayType === 'trabalho'
                      ? 'bg-white text-[#1F140E] shadow-2xs'
                      : 'text-[#6B5A50] hover:text-[#1F140E]'
                  }`}
                >
                  <Briefcase className="w-3 h-3 text-[#C85A17]" />
                  <span>Trabalho ({dailyWorkTargetHours}h)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDayType('folga')}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-all flex items-center gap-1 cursor-pointer min-h-[32px] press ${
                    dayType === 'folga'
                      ? 'bg-white text-[#1F140E] shadow-2xs'
                      : 'text-[#6B5A50] hover:text-[#1F140E]'
                  }`}
                >
                  <Sun className="w-3 h-3 text-[#C85A17]" />
                  <span>Folga ({dailyOffTargetHours}h)</span>
                </button>
              </div>
            </div>

            {/* Barra Fina de Pulso */}
            <div className="w-full h-2 bg-[#EAE3D8] rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  isGoalReached ? 'bg-emerald-700' : 'bg-[#C85A17]'
                }`}
                style={{ width: `${Math.max(todayHours > 0 ? 3 : 0, todayProgressPercent)}%` }}
              />
            </div>

            {/* Sequência Consecutiva (se houver) */}
            {currentStreak > 0 && (
              <div className="flex items-center gap-1.5 text-[11px] text-[#8E3608] font-medium pt-0.5">
                <Flame className="w-3.5 h-3.5 fill-current text-[#C85A17]" />
                <span>
                  <AnimatedCounter value={currentStreak} /> {currentStreak === 1 ? 'dia consecutivo' : 'dias consecutivos'} de foco real
                </span>
              </div>
            )}
          </section>

          {/* BLOCO HOJE: Metas planejadas para hoje + Atrasados */}
          {onTogglePlanItemStatus && (
            <div className="animate-reveal stagger-3">
              <BlocoHoje
                todayPlanItems={todayPlanItems}
                overdueItems={overdueItems}
                suggestedTasks={suggestedTasks}
                onToggleStatus={onTogglePlanItemStatus}
                onStartPomodoro={(taskId) => {
                  const matched = taskId ? suggestedTasks.find((t) => t.id === taskId) || priorityTask : priorityTask;
                  onStartStudy(matched);
                }}
                onRescheduleOverdue={onRescheduleOverdue || (() => {})}
                onAddSuggestedTask={onAddSuggestedTaskToPlan || (() => {})}
                onOpenAddPlanModal={onOpenAddPlanModal || (() => {})}
              />
            </div>
          )}
        </div>

        {/* ===================================================================
            COLUNA SECUNDÁRIA (Lado Direito, 5 Colunas no Desktop)
            =================================================================== */}
        <div className="lg:col-span-5 space-y-6 sm:space-y-7 animate-reveal stagger-4">
          {/* CARD DA JORNADA & ÚLTIMOS 7 DIAS (Com relevo e calor de linho/terracota) */}
          <div className="bg-[#FAF7F2] border border-[#E8E1D7] rounded-3xl p-6 sm:p-7 shadow-xs relative overflow-hidden space-y-6 transition-all hover-lift">
            {/* Decoração sutil de calor de linho/terracota no canto */}
            <div className="absolute top-0 right-0 w-48 h-48 bg-gradient-to-bl from-[#C85A17]/[0.055] via-[#C85A17]/[0.02] to-transparent rounded-bl-full pointer-events-none" />
            <div className="absolute bottom-0 left-0 w-32 h-32 bg-gradient-to-tr from-[#A25265]/[0.025] to-transparent rounded-tr-full pointer-events-none" />

            {/* JORNADA: Régua dos 6 Meses com Dia 26 · faltam 154 */}
            <section
              aria-labelledby="jornada-heading"
              className="space-y-3 relative z-10"
            >
            <div className="flex items-baseline justify-between gap-3">
              <h2 id="jornada-heading" className="text-xs font-semibold text-[#8D7B70]">
                Jornada dos {totalTargetDays} dias
              </h2>

              {onShareProgress && (
                <button
                  type="button"
                  onClick={onShareProgress}
                  className="text-xs font-semibold text-[#C85A17] hover:underline flex items-center gap-1 cursor-pointer min-h-[44px] px-1"
                  title="Compartilhar evolução"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>Compartilhar</span>
                </button>
              )}
            </div>

            {/* Número Principal Limpo: "Dia 26 · faltam 154" */}
            <div className="flex items-baseline gap-2 font-mono tabular-nums">
              <span className="text-3xl sm:text-4xl font-extrabold text-[#1F140E] tracking-tight">
                Dia <AnimatedCounter value={completedDays} />
              </span>
              <span className="text-sm sm:text-base font-medium text-[#8D7B70]">
                · faltam <AnimatedCounter value={remainingDays} />
              </span>
              <span className="text-xs font-bold text-[#C85A17] ml-auto">
                <AnimatedCounter value={progressPercent} suffix="%" />
              </span>
            </div>

            {/* A RÉGUA DOS 6 MESES (6 Segmentos com Preenchimento Físico) */}
            <div className="space-y-1.5">
              <div className="grid grid-cols-6 gap-1.5">
                {monthSegments.map((seg) => (
                  <div key={seg.monthNumber} className="space-y-1">
                    <div className="h-2.5 bg-[#EAE3D8] rounded-full overflow-hidden p-[1px] border border-[#DDD5C8]">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          seg.isCompleted
                            ? 'bg-[#C85A17]'
                            : seg.pct > 0
                            ? 'bg-[#8E3608]'
                            : 'bg-transparent'
                        }`}
                        style={{ width: `${seg.pct}%` }}
                      />
                    </div>
                    <span
                      className={`text-[10px] block text-center font-mono font-semibold ${
                        seg.isCurrent
                          ? 'text-[#C85A17] font-bold'
                          : seg.isCompleted
                          ? 'text-[#5C453B]'
                          : 'text-[#A39488]'
                      }`}
                    >
                      M{seg.monthNumber}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Linha de Marco e Previsão (Exibida SOMENTE quando houver dado real) */}
            <div className="text-xs text-[#6B5A50] space-y-1 pt-1">
              {currentMilestoneText && (
                <p className="truncate" title={currentMilestoneText}>
                  {currentMilestoneText}
                </p>
              )}

              {projectedDateStr && projectedDateStr !== '--' && (
                <p className="text-[11px] text-[#8D7B70]">
                  Previsão de conclusão:{' '}
                  <strong className="text-[#1F140E] font-mono">{projectedDateStr}</strong>
                </p>
              )}
            </div>
          </section>

            {/* ÚLTIMOS DIAS: Mini-gráfico de 7 barras estreitas */}
            <section
              aria-labelledby="ultimos-dias-heading"
              className="space-y-2.5 pt-5 border-t border-[#E8E1D7]/80 relative z-10"
            >
              <div className="flex items-baseline justify-between text-xs">
                <h2 id="ultimos-dias-heading" className="font-semibold text-[#8D7B70]">
                  Últimos 7 dias
                </h2>
                <span className="font-mono text-[#5C453B] tabular-nums font-medium text-[11px]">
                  {totalWeekHours > 0
                    ? `${totalWeekHours.toFixed(1)}h registradas`
                    : 'Nenhum registro nesta semana'}
                </span>
              </div>

              {/* Gráfico de 7 barras estreitas */}
              <div className="h-20 sm:h-24 flex items-end justify-between gap-2 pt-2 px-1">
                {last7Days.map((d) => {
                  const heightPct =
                    d.hours > 0 ? Math.max(12, Math.round((d.hours / maxDayHours) * 100)) : 4;
                  return (
                    <div
                      key={d.date}
                      className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end group"
                    >
                      {/* Horas em tooltip ou texto pequeno se > 0 */}
                      <span
                        className={`text-[10px] font-mono tabular-nums leading-none ${
                          d.hours > 0 ? 'text-[#5C453B] font-bold' : 'opacity-0'
                        }`}
                      >
                        {d.hours > 0 ? `${d.hours}h` : ''}
                      </span>

                      {/* Barra estreita */}
                      <div className="w-full max-w-[20px] bg-[#EAE3D8] h-full rounded-md flex items-end overflow-hidden">
                        <div
                          className={`w-full rounded-md transition-all duration-300 ${
                            d.isToday
                              ? 'bg-[#C85A17] shadow-xs'
                              : d.hours > 0
                              ? 'bg-[#8A7B70]'
                              : 'bg-transparent'
                          }`}
                          style={{ height: `${heightPct}%` }}
                        />
                      </div>

                      {/* Rótulo do Dia */}
                      <span
                        className={`text-[10px] font-semibold leading-none ${
                          d.isToday ? 'text-[#C85A17] font-bold' : 'text-[#8D7B70]'
                        }`}
                      >
                        {d.dayLabel.charAt(0)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
