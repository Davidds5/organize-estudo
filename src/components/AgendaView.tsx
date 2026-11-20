'use client';

import React, { useState, useMemo } from 'react';
import {
  StudyDayRecord,
  StudyTask,
  PlanItem,
  PlanItemPriority,
} from '@/types';
import { formatDateBr } from '@/lib/storage';
import { triggerHaptic } from '@/utils/haptics';
import { RoscaCumprimento } from './RoscaCumprimento';
import { ModalAdicionarItemPlano } from './ModalAdicionarItemPlano';
import {
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  Plus,
  CheckCircle2,
  Circle,
  Flag,
  BookOpen,
  Trash2,
  CalendarCheck,
  FileText,
  Save,
  Pencil,
  X,
} from 'lucide-react';

interface AgendaViewProps {
  planItems: PlanItem[];
  history: StudyDayRecord[];
  tasks: StudyTask[];
  quickSummary: string;
  onUpdateQuickSummary: (summary: string) => void;
  onAddPlanItem: (item: {
    title: string;
    date: string;
    taskId?: string | null;
    priority: PlanItemPriority;
    plannedMinutes: number;
  }) => void;
  onTogglePlanItemStatus: (item: PlanItem) => void;
  onUpdatePlanItem?: (id: string, updates: Partial<PlanItem>) => void;
  onDeletePlanItem: (id: string) => void;
  onReschedulePlanItem?: (id: string, newDate: string) => void;
  onRescheduleOverdue: () => void;
  onOpenRegistroModal: (initialDate?: string) => void;
  onStartStudy: (taskId?: string, taskTitle?: string) => void;
  onDeleteRecord?: (id: string) => void;
  onEditRecord?: (rec: StudyDayRecord) => void;
}

const MONTH_NAMES = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

const WEEKDAY_NAMES = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

export function AgendaView({
  planItems,
  history,
  tasks,
  quickSummary,
  onUpdateQuickSummary,
  onAddPlanItem,
  onTogglePlanItemStatus,
  onUpdatePlanItem,
  onDeletePlanItem,
  onReschedulePlanItem,
  onRescheduleOverdue,
  onOpenRegistroModal,
  onStartStudy,
  onDeleteRecord,
  onEditRecord,
}: AgendaViewProps) {
  // Data de hoje
  const today = new Date();
  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(
    today.getDate()
  ).padStart(2, '0')}`;

  // Estado do Mês Selecionado no Calendário
  const [currentYear, setCurrentYear] = useState(today.getFullYear());
  const [currentMonth, setCurrentMonth] = useState(today.getMonth()); // 0 a 11
  const [slideDirection, setSlideDirection] = useState<'next' | 'prev' | null>(null);

  // Estado do Dia Selecionado (padrão: hoje)
  const [selectedDate, setSelectedDate] = useState<string>(todayStr);

  // Período da Rosca
  const [roscaPeriod, setRoscaPeriod] = useState<'dia' | 'semana' | 'mes'>('semana');

  // Modal de Adicionar Item
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  // Modais de Edição de Registro de Horas e Meta do Plano
  const [editingRecord, setEditingRecord] = useState<StudyDayRecord | null>(null);
  const [editingPlanItem, setEditingPlanItem] = useState<PlanItem | null>(null);

  // Estado local para o Caderno de Foco
  const [summaryInput, setSummaryInput] = useState(quickSummary);
  const [isSummarySaved, setIsSummarySaved] = useState(false);

  // Navegação do Mês
  const handlePrevMonth = () => {
    triggerHaptic(10);
    setSlideDirection('prev');
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear((y) => y - 1);
    } else {
      setCurrentMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    triggerHaptic(10);
    setSlideDirection('next');
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear((y) => y + 1);
    } else {
      setCurrentMonth((m) => m + 1);
    }
  };

  const handleGoToday = () => {
    triggerHaptic(15);
    setCurrentYear(today.getFullYear());
    setCurrentMonth(today.getMonth());
    setSelectedDate(todayStr);
  };

  // Cálculo da grade mensal de 7 colunas (semana iniciando no Domingo)
  const calendarDays = useMemo(() => {
    const firstDay = new Date(currentYear, currentMonth, 1);
    const lastDay = new Date(currentYear, currentMonth + 1, 0);

    const firstDayOfWeek = firstDay.getDay(); // 0 = Domingo, 6 = Sábado
    const daysInMonth = lastDay.getDate();

    const days = [];

    // Dias do mês anterior para completar a 1ª semana
    const prevMonthLastDay = new Date(currentYear, currentMonth, 0).getDate();
    for (let i = firstDayOfWeek - 1; i >= 0; i--) {
      const d = prevMonthLastDay - i;
      const prevM = currentMonth === 0 ? 11 : currentMonth - 1;
      const prevY = currentMonth === 0 ? currentYear - 1 : currentYear;
      const dateStr = `${prevY}-${String(prevM + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      days.push({
        dayNumber: d,
        dateStr,
        isCurrentMonth: false,
      });
    }

    // Dias do mês atual
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(d).padStart(
        2,
        '0'
      )}`;
      days.push({
        dayNumber: d,
        dateStr,
        isCurrentMonth: true,
      });
    }

    // Dias do próximo mês para completar a última semana (múltiplo de 7)
    const remaining = (7 - (days.length % 7)) % 7;
    for (let d = 1; d <= remaining; d++) {
      const nextM = currentMonth === 11 ? 0 : currentMonth + 1;
      const nextY = currentMonth === 11 ? currentYear + 1 : currentYear;
      const dateStr = `${nextY}-${String(nextM + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      days.push({
        dayNumber: d,
        dateStr,
        isCurrentMonth: false,
      });
    }

    return days;
  }, [currentYear, currentMonth]);

  // Mapa rápido de dados por dia
  const dataByDay = useMemo(() => {
    const map: Record<
      string,
      {
        records: StudyDayRecord[];
        totalHours: number;
        planItems: PlanItem[];
        completedPlanCount: number;
        hasOverdue: boolean;
      }
    > = {};

    // Registros de estudo
    history.forEach((rec) => {
      if (!map[rec.date]) {
        map[rec.date] = {
          records: [],
          totalHours: 0,
          planItems: [],
          completedPlanCount: 0,
          hasOverdue: false,
        };
      }
      map[rec.date].records.push(rec);
      map[rec.date].totalHours += rec.hours || 0;
    });

    // Itens do plano
    planItems.forEach((item) => {
      if (!map[item.date]) {
        map[item.date] = {
          records: [],
          totalHours: 0,
          planItems: [],
          completedPlanCount: 0,
          hasOverdue: false,
        };
      }
      map[item.date].planItems.push(item);
      if (item.status === 'concluido') {
        map[item.date].completedPlanCount++;
      }
      if (item.date < todayStr && item.status !== 'concluido' && item.status !== 'pulado') {
        map[item.date].hasOverdue = true;
      }
    });

    return map;
  }, [history, planItems, todayStr]);

  // Itens atrasados globais
  const overdueItems = useMemo(() => {
    return planItems.filter(
      (item) => item.date < todayStr && item.status !== 'concluido' && item.status !== 'pulado'
    );
  }, [planItems, todayStr]);

  // Dados do dia selecionado
  const selectedDayData = dataByDay[selectedDate] || {
    records: [],
    totalHours: 0,
    planItems: [],
    completedPlanCount: 0,
    hasOverdue: false,
  };

  // Itens para a Rosca conforme o período selecionado
  const roscaItems = useMemo(() => {
    if (roscaPeriod === 'dia') {
      return planItems.filter((i) => i.date === selectedDate);
    }
    if (roscaPeriod === 'mes') {
      const monthPrefix = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}`;
      return planItems.filter((i) => i.date.startsWith(monthPrefix));
    }
    // 'semana': últimos 7 dias a partir do dia selecionado ou semana atual
    const sel = new Date(selectedDate + 'T12:00:00');
    const dayOfWeek = sel.getDay();
    const startOfWeek = new Date(sel);
    startOfWeek.setDate(sel.getDate() - dayOfWeek);
    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(startOfWeek.getDate() + 6);

    const startStr = startOfWeek.toISOString().slice(0, 10);
    const endStr = endOfWeek.toISOString().slice(0, 10);

    return planItems.filter((i) => i.date >= startStr && i.date <= endStr);
  }, [roscaPeriod, planItems, selectedDate, currentYear, currentMonth]);

  const handleSaveSummary = () => {
    triggerHaptic(15);
    onUpdateQuickSummary(summaryInput);
    setIsSummarySaved(true);
    setTimeout(() => setIsSummarySaved(false), 2000);
  };

  return (
    <div className="space-y-6 sm:space-y-8 animate-fade-in pb-12">
      {/* 1. TOPO DA AGENDA: TÍTULO & NAVEGAÇÃO */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E6E0D6] pb-4">
        <div>
          <h1 className="font-serif-display text-2xl sm:text-3xl font-semibold text-[#1F140E] tracking-tight">
            Agenda de Estudos
          </h1>
          <p className="text-xs sm:text-sm text-[#6B5A50]">
            Planeje seu dia, acompanhe suas horas reais e mantenha o ritmo consistente.
          </p>
        </div>

        {/* Botão Novo Plano */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              triggerHaptic(15);
              setIsAddModalOpen(true);
            }}
            className="btn-tactile px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-bold flex items-center gap-2 cursor-pointer shadow-tactile"
          >
            <Plus className="w-4 h-4" />
            <span>Planejar Estudo</span>
          </button>
        </div>
      </div>

      {/* 2. GRID PRINCIPAL: CALENDÁRIO + ROSCA (Desktop 7/5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
        {/* ===================================================================
            COLUNA ESQUERDA: CALENDÁRIO MENSAL (7 Colunas no Desktop)
            =================================================================== */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-[#FAF7F2] border border-[#E8E1D7] rounded-3xl p-5 sm:p-7 shadow-xs relative overflow-hidden transition-all">
            {/* Decoração sutil de calor de linho/terracota no canto */}
            <div className="absolute top-0 right-0 w-48 h-48 bg-gradient-to-bl from-[#C85A17]/[0.055] via-[#C85A17]/[0.02] to-transparent rounded-bl-full pointer-events-none" />
            <div className="absolute bottom-0 left-0 w-32 h-32 bg-gradient-to-tr from-[#A25265]/[0.025] to-transparent rounded-tr-full pointer-events-none" />
            {/* Barra de Navegação do Mês */}
            <div className="flex items-center justify-between gap-2 mb-5">
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold text-[#1F140E] flex items-center gap-2">
                  <CalendarIcon className="w-4 h-4 text-[#C85A17]" />
                  <span>
                    {MONTH_NAMES[currentMonth]} de {currentYear}
                  </span>
                </h2>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleGoToday}
                  className="btn-secondary-tactile px-2.5 py-1 rounded-xl text-xs font-bold text-[#1F140E] cursor-pointer mr-1"
                  title="Ir para o dia de hoje"
                >
                  Hoje
                </button>
                <button
                  type="button"
                  onClick={handlePrevMonth}
                  className="btn-secondary-tactile p-1.5 rounded-xl text-[#1F140E] hover:text-[#C85A17] cursor-pointer"
                  aria-label="Mês anterior"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleNextMonth}
                  className="btn-secondary-tactile p-1.5 rounded-xl text-[#1F140E] hover:text-[#C85A17] cursor-pointer"
                  aria-label="Próximo mês"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Cabeçalho dos Dias da Semana */}
            <div className="grid grid-cols-7 gap-1 sm:gap-2 mb-2 text-center">
              {WEEKDAY_NAMES.map((name, idx) => (
                <div
                  key={name}
                  className={`text-[11px] font-bold uppercase tracking-wider py-1 ${
                    idx === 0 || idx === 6 ? 'text-[#C85A17]' : 'text-[#8D7B70]'
                  }`}
                >
                  {name}
                </div>
              ))}
            </div>

            {/* Grade dos Dias do Mês */}
            <div
              key={`${currentYear}-${currentMonth}`}
              className={`grid grid-cols-7 gap-1 sm:gap-2 ${
                slideDirection === 'next'
                  ? 'animate-slide-next'
                  : slideDirection === 'prev'
                  ? 'animate-slide-prev'
                  : ''
              }`}
            >
              {calendarDays.map((day) => {
                const info = dataByDay[day.dateStr];
                const isToday = day.dateStr === todayStr;
                const isSelected = day.dateStr === selectedDate;
                const hasHours = info && info.totalHours > 0;
                const planCount = info?.planItems?.length || 0;
                const allPlanCompleted =
                  planCount > 0 && info.completedPlanCount === planCount;
                const isPast = day.dateStr < todayStr;
                const isPastUnfinished = isPast && planCount > 0 && !allPlanCompleted;

                return (
                  <button
                    key={day.dateStr}
                    type="button"
                    onClick={() => {
                      triggerHaptic(10);
                      setSelectedDate(day.dateStr);
                    }}
                    className={`min-h-[64px] sm:min-h-[76px] p-1.5 sm:p-2 rounded-2xl border flex flex-col justify-between items-stretch text-left transition-all duration-150 cursor-pointer hover-lift press ${
                      isSelected
                        ? 'bg-[#1F140E] text-white border-[#1F140E] shadow-tactile scale-[1.02] z-10'
                        : isToday
                        ? 'bg-white border-[#C85A17] text-[#1F140E] shadow-xs'
                        : day.isCurrentMonth
                        ? 'bg-white border-[#E6E0D6] text-[#1F140E] hover:border-[#C85A17]/40'
                        : 'bg-[#F2ECE3]/40 border-transparent text-[#A8988B] opacity-60'
                    }`}
                  >
                    {/* Número do Dia + Indicador de Hoje */}
                    <div className="flex items-center justify-between">
                      <span
                        className={`font-mono text-xs sm:text-sm font-bold tabular-nums ${
                          isSelected
                            ? 'text-white'
                            : isToday
                            ? 'text-[#C85A17] font-extrabold'
                            : ''
                        }`}
                      >
                        {day.dayNumber}
                      </span>

                      {/* Check verde se todos os planos do dia foram concluídos */}
                      {allPlanCompleted && (
                        <CheckCircle2
                          className={`w-3 h-3 ${isSelected ? 'text-emerald-400' : 'text-[#2E7D32]'}`}
                        />
                      )}
                    </div>

                    {/* Marcadores do Dia */}
                    <div className="space-y-0.5 mt-1">
                      {/* Horas estudadas (ponto ou badge terracota) */}
                      {hasHours && (
                        <span
                          className={`inline-flex items-center gap-0.5 px-1 py-0.2 rounded-md font-mono text-[9px] font-bold tabular-nums leading-tight ${
                            isSelected
                              ? 'bg-white/20 text-white'
                              : 'bg-[#C85A17]/10 text-[#C85A17]'
                          }`}
                          title={`${info.totalHours.toFixed(1)}h estudadas`}
                        >
                          <span className="w-1 h-1 rounded-full bg-current inline-block" />
                          <span>{info.totalHours.toFixed(1)}h</span>
                        </span>
                      )}

                      {/* Itens planejados */}
                      {planCount > 0 && (
                        <span
                          className={`block text-[9px] font-semibold truncate ${
                            isSelected
                              ? 'text-white/80'
                              : isPastUnfinished
                              ? 'text-[#8D7B70]'
                              : 'text-[#6B5A50]'
                          }`}
                          title={`${planCount} itens planejados`}
                        >
                          {planCount} {planCount === 1 ? 'meta' : 'metas'}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Rosca de Cumprimento no Desktop/Mobile */}
          <RoscaCumprimento
            period={roscaPeriod}
            onPeriodChange={setRoscaPeriod}
            items={roscaItems}
            overdueCount={overdueItems.length}
            onRescheduleOverdue={onRescheduleOverdue}
          />
        </div>

        {/* ===================================================================
            COLUNA DIREITA: PAINEL DO DIA SELECIONADO (5 Colunas no Desktop)
            =================================================================== */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-[#FAF7F2] border border-[#E8E1D7] rounded-3xl p-5 sm:p-7 shadow-xs space-y-6 relative overflow-hidden transition-all">
            {/* Decoração sutil de calor de linho/terracota no canto */}
            <div className="absolute top-0 right-0 w-48 h-48 bg-gradient-to-bl from-[#C85A17]/[0.055] via-[#C85A17]/[0.02] to-transparent rounded-bl-full pointer-events-none" />
            <div className="absolute bottom-0 left-0 w-32 h-32 bg-gradient-to-tr from-[#A25265]/[0.025] to-transparent rounded-tr-full pointer-events-none" />
            {/* Cabeçalho do Dia */}
            <div className="border-b border-[#E8E1D7]/80 pb-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#C85A17]">
                  {selectedDate === todayStr ? 'Hoje · ' : ''}
                  Painel do Dia
                </span>
                <span className="text-xs font-mono font-bold text-[#8D7B70]">
                  {formatDateBr(selectedDate)}
                </span>
              </div>

              <div className="flex items-baseline justify-between mt-1">
                <h3 className="font-serif-display text-xl sm:text-2xl font-bold text-[#1F140E]">
                  {selectedDayData.totalHours > 0
                    ? `${selectedDayData.totalHours.toFixed(1)}h estudadas`
                    : 'Sem estudos registrados'}
                </h3>

                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic(15);
                    setIsAddModalOpen(true);
                  }}
                  className="btn-secondary-tactile px-3 py-1.5 rounded-xl text-xs font-bold text-[#C85A17] flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Adicionar Meta</span>
                </button>
              </div>
            </div>

            {/* SEÇÃO 1: O QUE PLANEJO / PLANEJEI */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-[#8D7B70] uppercase tracking-wider flex items-center gap-1.5">
                  <CalendarCheck className="w-3.5 h-3.5 text-[#C85A17]" />
                  <span>Metas Planejadas ({selectedDayData.planItems.length})</span>
                </h4>
              </div>

              {selectedDayData.planItems.length > 0 ? (
                <div className="space-y-2">
                  {selectedDayData.planItems.map((item) => {
                    const isCompleted = item.status === 'concluido';
                    return (
                      <div
                        key={item.id}
                        className={`p-3.5 rounded-2xl border transition-all flex items-center justify-between gap-3 ${
                          isCompleted
                            ? 'bg-white/50 border-[#E8E1D7] text-[#8D7B70]'
                            : 'bg-white border-[#E6E0D6] shadow-xs text-[#1F140E]'
                        }`}
                      >
                        {/* Checkbox tátil + Título */}
                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                          <button
                            type="button"
                            onClick={() => {
                              triggerHaptic(20);
                              onTogglePlanItemStatus(item);
                            }}
                            className={`shrink-0 transition-transform active:scale-90 cursor-pointer ${
                              isCompleted
                                ? 'text-[#2E7D32]'
                                : 'text-[#8D7B70] hover:text-[#C85A17]'
                            }`}
                            aria-label={isCompleted ? 'Desmarcar' : 'Marcar concluído'}
                          >
                            {isCompleted ? (
                              <CheckCircle2 className="w-5 h-5 fill-current" />
                            ) : (
                              <Circle className="w-5 h-5 stroke-[2]" />
                            )}
                          </button>

                          <div className="min-w-0 flex-1">
                            <p
                              className={`text-xs sm:text-sm font-semibold truncate ${
                                isCompleted ? 'line-through text-[#8D7B70]' : 'text-[#1F140E]'
                              }`}
                            >
                              {item.title}
                            </p>

                            <div className="flex items-center gap-2 mt-0.5 text-[10px]">
                              {/* Prioridade */}
                              <span
                                className={`inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded-md font-bold uppercase tracking-wider text-[9px] ${
                                  item.priority === 'alta'
                                    ? 'bg-[#C85A17]/10 text-[#C85A17]'
                                    : item.priority === 'media'
                                    ? 'bg-amber-100 text-amber-800'
                                    : 'bg-stone-100 text-stone-600'
                                }`}
                              >
                                <Flag className="w-2.5 h-2.5" />
                                <span>{item.priority}</span>
                              </span>

                              <span className="font-mono text-[#6B5A50]">
                                {item.doneMinutes > 0 ? `${item.doneMinutes}/` : ''}
                                {item.plannedMinutes} min
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Ações: Estudar ou Excluir */}
                        <div className="flex items-center gap-1 shrink-0">
                          {!isCompleted && (
                            <button
                              type="button"
                              onClick={() => {
                                triggerHaptic(15);
                                onStartStudy(item.taskId || undefined, item.title);
                              }}
                              className="btn-secondary-tactile py-1 px-2.5 rounded-xl text-xs font-bold text-[#C85A17] cursor-pointer"
                              title="Iniciar Pomodoro"
                            >
                              Estudar
                            </button>
                          )}

                          {onReschedulePlanItem && item.status !== 'concluido' && (
                            <button
                              type="button"
                              onClick={() => {
                                triggerHaptic(10);
                                const nextDay = new Date();
                                nextDay.setDate(nextDay.getDate() + 1);
                                const nextDayStr = `${nextDay.getFullYear()}-${String(nextDay.getMonth() + 1).padStart(2, '0')}-${String(nextDay.getDate()).padStart(2, '0')}`;
                                const targetDate = item.date < todayStr ? todayStr : nextDayStr;
                                onReschedulePlanItem(item.id, targetDate);
                              }}
                              className="p-1.5 rounded-xl text-[#8D7B70] hover:text-[#C85A17] hover:bg-terracotta/10 transition-colors cursor-pointer"
                              title={item.date < todayStr ? 'Reagendar para hoje' : 'Adiar para amanhã'}
                            >
                              <CalendarIcon className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {onUpdatePlanItem && (
                            <button
                              type="button"
                              onClick={() => {
                                triggerHaptic(10);
                                setEditingPlanItem({ ...item });
                              }}
                              className="p-1.5 rounded-xl text-[#8D7B70] hover:text-[#C85A17] hover:bg-terracotta/10 transition-colors cursor-pointer"
                              title="Editar meta planejada"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => {
                              triggerHaptic(10);
                              onDeletePlanItem(item.id);
                            }}
                            className="p-1.5 rounded-xl text-[#8D7B70] hover:text-red-700 hover:bg-red-50 transition-colors cursor-pointer"
                            title="Remover meta do dia"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="p-4 bg-white/70 border border-dashed border-[#E0D8CB] rounded-2xl text-center space-y-1.5">
                  <p className="text-xs text-[#6B5A50]">
                    Nenhuma meta agendada para este dia.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic(15);
                      setIsAddModalOpen(true);
                    }}
                    className="text-xs font-bold text-[#C85A17] hover:underline cursor-pointer inline-flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Adicionar primeira meta</span>
                  </button>
                </div>
              )}
            </div>

            {/* SEÇÃO 2: O QUE ESTUDEI (REGISTROS REAIS DO DIA) */}
            <div className="space-y-3 pt-3 border-t border-[#E8E1D7]/80">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-[#8D7B70] uppercase tracking-wider flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5 text-[#C85A17]" />
                  <span>Horas Registradas ({selectedDayData.records.length})</span>
                </h4>

                <button
                  type="button"
                  onClick={() => onOpenRegistroModal(selectedDate)}
                  className="text-xs font-bold text-[#C85A17] hover:underline cursor-pointer py-0.5"
                >
                  + Lançar Horas
                </button>
              </div>

              {selectedDayData.records.length > 0 ? (
                <div className="space-y-2">
                  {selectedDayData.records.map((rec) => (
                    <div
                      key={rec.id}
                      className="p-3 bg-white border border-[#E6E0D6] rounded-2xl text-xs space-y-1 shadow-2xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-[#1F140E]">
                          {rec.taskTitle || rec.topics[0] || 'Sessão de Estudo'}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono font-bold text-[#C85A17] tabular-nums">
                            {rec.hours}h
                          </span>
                          {onEditRecord && (
                            <button
                              type="button"
                              onClick={() => {
                                triggerHaptic(10);
                                setEditingRecord({ ...rec });
                              }}
                              className="p-1 rounded-lg text-[#8D7B70] hover:text-[#C85A17] hover:bg-terracotta/10 transition-colors cursor-pointer"
                              title="Editar registro de horas"
                            >
                              <Pencil className="w-3 h-3" />
                            </button>
                          )}
                          {onDeleteRecord && (
                            <button
                              type="button"
                              onClick={() => {
                                triggerHaptic(10);
                                onDeleteRecord(rec.id);
                              }}
                              className="p-1 rounded-lg text-[#8D7B70] hover:text-red-700 hover:bg-red-50 transition-colors cursor-pointer"
                              title="Excluir lançamento de horas"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </div>

                      {rec.notes && (
                        <p className="text-[11px] text-[#6B5A50] italic line-clamp-2">
                          “{rec.notes}”
                        </p>
                      )}

                      <div className="flex items-center gap-2 text-[10px] text-[#8D7B70] pt-0.5">
                        <span className="capitalize">
                          {rec.source === 'pomodoro' ? '🍅 Pomodoro' : '✍️ Manual'}
                        </span>
                        <span>·</span>
                        <span>{rec.dayType === 'trabalho' ? 'Dia de Trabalho' : 'Dia de Folga'}</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[#8D7B70] italic">
                  Nenhum bloco de estudo concluído nesta data ainda.
                </p>
              )}
            </div>

            {/* SEÇÃO 3: CADERNO DE FOCO (NOTA DO DIA / REFLEXÃO) */}
            <div className="space-y-2 pt-3 border-t border-[#E8E1D7]/80">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="focus-notes-input"
                  className="text-xs font-bold text-[#8D7B70] uppercase tracking-wider flex items-center gap-1.5"
                >
                  <FileText className="w-3.5 h-3.5 text-[#C85A17]" />
                  <span>Caderno de Foco & Notas</span>
                </label>

                {isSummarySaved && (
                  <span className="text-[11px] font-bold text-emerald-800 animate-fade-in">
                    Salvo!
                  </span>
                )}
              </div>

              <textarea
                id="focus-notes-input"
                rows={3}
                value={summaryInput}
                onChange={(e) => setSummaryInput(e.target.value)}
                placeholder="Anote dúvidas, ideias, links ou insights importantes dos seus estudos..."
                className="w-full bg-white border border-[#E6E0D6] rounded-2xl p-3 text-xs text-[#1F140E] placeholder-[#A8988B] focus:outline-none focus:border-[#C85A17] focus:ring-1 focus:ring-[#C85A17]"
              />

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleSaveSummary}
                  className="btn-secondary-tactile px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer text-[#1F140E]"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Salvar Notas</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* MODAL DE ADICIONAR ITEM AO PLANO */}
      <ModalAdicionarItemPlano
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        selectedDate={selectedDate}
        tasks={tasks}
        onSave={onAddPlanItem}
      />

      {/* MODAL DE EDIÇÃO DE REGISTRO DE HORAS */}
      {editingRecord && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[#FAF7F2] border border-[#E8E1D7] w-full max-w-md rounded-3xl p-6 shadow-2xl space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-[#E8E1D7] pb-3">
              <h3 className="text-base font-bold text-[#1F140E] flex items-center gap-2">
                <Pencil className="w-4 h-4 text-[#C85A17]" />
                <span>Editar Registro de Estudo</span>
              </h3>
              <button
                type="button"
                onClick={() => setEditingRecord(null)}
                className="p-1.5 rounded-xl text-[#8D7B70] hover:text-[#1F140E] hover:bg-black/5 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!editingRecord) return;
                triggerHaptic(15);
                onEditRecord?.(editingRecord);
                setEditingRecord(null);
              }}
              className="space-y-4 text-xs"
            >
              <div>
                <label className="block font-bold text-[#1F140E] mb-1">O que você fez / Tópico:</label>
                <input
                  type="text"
                  required
                  value={editingRecord.topics[0] || editingRecord.taskTitle || ''}
                  onChange={(e) => {
                    const val = e.target.value;
                    setEditingRecord({
                      ...editingRecord,
                      topics: [val],
                      taskTitle: editingRecord.taskId ? editingRecord.taskTitle : val,
                    });
                  }}
                  className="w-full bg-white border border-[#E6E0D6] rounded-xl px-3 py-2 text-xs text-[#1F140E] focus:outline-none focus:border-[#C85A17]"
                  placeholder="Ex: Ajustando meus projetos"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#1F140E] mb-1">Horas dedicadas:</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0.1"
                    max="16"
                    required
                    value={editingRecord.hours}
                    onChange={(e) =>
                      setEditingRecord({
                        ...editingRecord,
                        hours: parseFloat(e.target.value) || 0,
                      })
                    }
                    className="w-full bg-white border border-[#E6E0D6] rounded-xl px-3 py-2 text-xs font-mono font-bold text-[#1F140E] focus:outline-none focus:border-[#C85A17]"
                  />
                </div>

                <div>
                  <label className="block font-bold text-[#1F140E] mb-1">Tipo de Dia:</label>
                  <select
                    value={editingRecord.dayType}
                    onChange={(e) =>
                      setEditingRecord({
                        ...editingRecord,
                        dayType: e.target.value as 'trabalho' | 'folga',
                      })
                    }
                    className="w-full bg-white border border-[#E6E0D6] rounded-xl px-3 py-2 text-xs font-bold text-[#1F140E] focus:outline-none focus:border-[#C85A17]"
                  >
                    <option value="trabalho">💼 Trabalho (meta 2h)</option>
                    <option value="folga">🏖️ Folga (meta 4h)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-[#1F140E] mb-1">Notas / Diário da Sessão:</label>
                <textarea
                  rows={3}
                  value={editingRecord.notes || ''}
                  onChange={(e) =>
                    setEditingRecord({
                      ...editingRecord,
                      notes: e.target.value,
                    })
                  }
                  className="w-full bg-white border border-[#E6E0D6] rounded-xl p-3 text-xs text-[#1F140E] focus:outline-none focus:border-[#C85A17]"
                  placeholder="Detalhes do que foi feito, dificuldades ou aprendizados..."
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E8E1D7]">
                <button
                  type="button"
                  onClick={() => setEditingRecord(null)}
                  className="btn-secondary-tactile px-4 py-2 rounded-xl text-xs font-bold text-[#6B5A50] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="btn-tactile px-4 py-2 rounded-xl text-xs font-bold text-white cursor-pointer"
                >
                  Salvar Alterações
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL DE EDIÇÃO DE META PLANEJADA */}
      {editingPlanItem && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[#FAF7F2] border border-[#E8E1D7] w-full max-w-md rounded-3xl p-6 shadow-2xl space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-[#E8E1D7] pb-3">
              <h3 className="text-base font-bold text-[#1F140E] flex items-center gap-2">
                <Pencil className="w-4 h-4 text-[#C85A17]" />
                <span>Editar Meta do Dia</span>
              </h3>
              <button
                type="button"
                onClick={() => setEditingPlanItem(null)}
                className="p-1.5 rounded-xl text-[#8D7B70] hover:text-[#1F140E] hover:bg-black/5 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!editingPlanItem) return;
                triggerHaptic(15);
                onUpdatePlanItem?.(editingPlanItem.id, {
                  title: editingPlanItem.title,
                  plannedMinutes: editingPlanItem.plannedMinutes,
                  priority: editingPlanItem.priority,
                });
                setEditingPlanItem(null);
              }}
              className="space-y-4 text-xs"
            >
              <div>
                <label className="block font-bold text-[#1F140E] mb-1">Título da Meta:</label>
                <input
                  type="text"
                  required
                  value={editingPlanItem.title}
                  onChange={(e) =>
                    setEditingPlanItem({
                      ...editingPlanItem,
                      title: e.target.value,
                    })
                  }
                  className="w-full bg-white border border-[#E6E0D6] rounded-xl px-3 py-2 text-xs text-[#1F140E] focus:outline-none focus:border-[#C85A17]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#1F140E] mb-1">Tempo Previsto:</label>
                  <select
                    value={editingPlanItem.plannedMinutes}
                    onChange={(e) =>
                      setEditingPlanItem({
                        ...editingPlanItem,
                        plannedMinutes: parseInt(e.target.value, 10),
                      })
                    }
                    className="w-full bg-white border border-[#E6E0D6] rounded-xl px-3 py-2 text-xs font-bold text-[#1F140E] focus:outline-none focus:border-[#C85A17]"
                  >
                    <option value={15}>15 minutos</option>
                    <option value={30}>30 minutos (1 Pomodoro)</option>
                    <option value={45}>45 minutos</option>
                    <option value={60}>60 minutos (1 hora)</option>
                    <option value={90}>90 minutos (1h30)</option>
                    <option value={120}>120 minutos (2 horas)</option>
                    <option value={180}>180 minutos (3 horas)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-[#1F140E] mb-1">Prioridade:</label>
                  <select
                    value={editingPlanItem.priority}
                    onChange={(e) =>
                      setEditingPlanItem({
                        ...editingPlanItem,
                        priority: e.target.value as PlanItemPriority,
                      })
                    }
                    className="w-full bg-white border border-[#E6E0D6] rounded-xl px-3 py-2 text-xs font-bold text-[#1F140E] focus:outline-none focus:border-[#C85A17]"
                  >
                    <option value="alta">🔴 Alta</option>
                    <option value="media">🟡 Média</option>
                    <option value="baixa">⚪ Baixa</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E8E1D7]">
                <button
                  type="button"
                  onClick={() => setEditingPlanItem(null)}
                  className="btn-secondary-tactile px-4 py-2 rounded-xl text-xs font-bold text-[#6B5A50] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="btn-tactile px-4 py-2 rounded-xl text-xs font-bold text-white cursor-pointer"
                >
                  Salvar Alterações
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
