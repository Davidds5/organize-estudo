'use client';

import React from 'react';
import { PlanItem, StudyTask } from '@/types';
import { triggerHaptic } from '@/utils/haptics';
import {
  CheckCircle2,
  Circle,
  Play,
  Plus,
  AlertTriangle,
  RefreshCw,
  Sparkles,
  Calendar,
  Flag,
} from 'lucide-react';

interface BlocoHojeProps {
  todayPlanItems: PlanItem[];
  overdueItems: PlanItem[];
  suggestedTasks: StudyTask[];
  onToggleStatus: (item: PlanItem) => void;
  onStartPomodoro: (taskId?: string, taskTitle?: string) => void;
  onRescheduleOverdue: () => void;
  onAddSuggestedTask: (task: StudyTask) => void;
  onOpenAddPlanModal: () => void;
}

export function BlocoHoje({
  todayPlanItems,
  overdueItems,
  suggestedTasks,
  onToggleStatus,
  onStartPomodoro,
  onRescheduleOverdue,
  onAddSuggestedTask,
  onOpenAddPlanModal,
}: BlocoHojeProps) {
  const hasPlanToday = todayPlanItems.length > 0;
  const overdueCount = overdueItems.length;

  return (
    <section
      aria-labelledby="bloco-hoje-heading"
      className="bg-[#FAF7F2] border border-[#E8E1D7] rounded-3xl p-5 sm:p-7 shadow-xs space-y-4 relative overflow-hidden transition-all hover-lift"
    >
      {/* Decoração sutil de calor de linho/terracota no canto */}
      <div className="absolute top-0 right-0 w-48 h-48 bg-gradient-to-bl from-[#C85A17]/[0.055] via-[#C85A17]/[0.02] to-transparent rounded-bl-full pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-32 h-32 bg-gradient-to-tr from-[#A25265]/[0.02] to-transparent rounded-tr-full pointer-events-none" />
      {/* Cabeçalho do Bloco */}
      <div className="flex items-center justify-between gap-3 border-b border-[#E8E1D7]/70 pb-3">
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-[#C85A17]" />
          <h2 id="bloco-hoje-heading" className="text-sm font-bold text-[#1F140E]">
            Plano de Hoje
          </h2>
        </div>

        {hasPlanToday && (
          <button
            type="button"
            onClick={onOpenAddPlanModal}
            className="text-xs font-bold text-[#C85A17] hover:underline flex items-center gap-1 cursor-pointer py-1 px-2 rounded-lg hover:bg-[#C85A17]/5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Adicionar</span>
          </button>
        )}
      </div>

      {/* Atrasados no Topo (se houver) */}
      {overdueCount > 0 && (
        <div className="bg-[#FAF3E8] border border-[#E8DAC2] rounded-2xl p-3 sm:p-3.5 flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <AlertTriangle className="w-4 h-4 text-[#C85A17] shrink-0" />
            <div className="min-w-0">
              <span className="font-bold text-[#5A4025]">
                {overdueCount} {overdueCount === 1 ? 'item pendente' : 'itens pendentes'} de dias anteriores
              </span>
              <p className="text-[11px] text-[#7A5B3E] truncate">
                {overdueItems.map((i) => i.title).join(', ')}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              triggerHaptic(15);
              onRescheduleOverdue();
            }}
            className="btn-tactile px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className="w-3 h-3" />
            <span>Reagendar para hoje</span>
          </button>
        </div>
      )}

      {/* Lista do Plano de Hoje */}
      {hasPlanToday ? (
        <div className="space-y-2.5">
          {todayPlanItems.map((item) => {
            const isCompleted = item.status === 'concluido';
            return (
              <div
                key={item.id}
                className={`p-3.5 rounded-2xl border transition-all duration-200 flex items-center justify-between gap-3 hover-lift press ${
                  isCompleted
                    ? 'bg-white/50 border-[#E8E1D7] text-[#8D7B70] opacity-85'
                    : 'bg-white border-[#E6E0D6] shadow-xs text-[#1F140E]'
                }`}
              >
                {/* Checkbox tátil + Título */}
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic(20);
                      onToggleStatus(item);
                    }}
                    className={`shrink-0 transition-transform active:scale-90 cursor-pointer ${
                      isCompleted ? 'text-[#2E7D32]' : 'text-[#8D7B70] hover:text-[#C85A17]'
                    }`}
                    title={isCompleted ? 'Marcar como pendente' : 'Marcar como concluído'}
                    aria-label={isCompleted ? 'Marcar como pendente' : 'Marcar como concluído'}
                  >
                    {isCompleted ? (
                      <CheckCircle2 className="w-5 h-5 fill-current animate-check-icon" />
                    ) : (
                      <Circle className="w-5 h-5 stroke-[2]" />
                    )}
                  </button>

                  <div className="min-w-0 flex-1">
                    <p
                      className={`text-xs sm:text-sm font-semibold truncate transition-all duration-200 ${
                        isCompleted ? 'line-through text-[#8D7B70]' : 'text-[#1F140E]'
                      }`}
                    >
                      {item.title}
                    </p>

                    <div className="flex items-center gap-2 mt-0.5 text-[11px]">
                      {/* Badge de Prioridade */}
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

                      {/* Minutos planejados */}
                      <span className="font-mono text-[#6B5A50]">
                        {item.doneMinutes > 0 ? `${item.doneMinutes}/` : ''}
                        {item.plannedMinutes} min
                      </span>
                    </div>
                  </div>
                </div>

                {/* Botão de Estudar (se não concluído) */}
                {!isCompleted && (
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic(15);
                      onStartPomodoro(item.taskId || undefined, item.title);
                    }}
                    className="btn-secondary-tactile py-1.5 px-3 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer shrink-0 text-[#C85A17]"
                    title="Iniciar sessão de Pomodoro com esta tarefa"
                  >
                    <Play className="w-3 h-3 fill-current" />
                    <span className="hidden sm:inline">Estudar</span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        /* Se não houver plano hoje: Sugestões inteligentes */
        <div className="space-y-3 py-1">
          <p className="text-xs text-[#6B5A50]">
            Nenhum estudo agendado para hoje ainda. Que tal planejar seu próximo passo?
          </p>

          {suggestedTasks.length > 0 && (
            <div className="space-y-2">
              <span className="text-[11px] font-bold text-[#8D7B70] uppercase tracking-wider flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-[#C85A17]" />
                Sugestões do seu cronograma
              </span>

              <div className="space-y-1.5">
                {suggestedTasks.slice(0, 3).map((task) => (
                  <div
                    key={task.id}
                    className="p-3 bg-white border border-[#E6E0D6] rounded-2xl flex items-center justify-between gap-2.5 text-xs shadow-2xs hover-lift press transition-all"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-[#1F140E] truncate">
                        {task.title}
                      </p>
                      <span className="text-[10px] text-[#8D7B70]">
                        Mês {task.month} · Semana {task.week}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic(15);
                        onAddSuggestedTask(task);
                      }}
                      className="btn-secondary-tactile py-1 px-2.5 rounded-xl text-xs font-bold text-[#C85A17] flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Agendar</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="pt-2">
            <button
              type="button"
              onClick={onOpenAddPlanModal}
              className="btn-secondary-tactile w-full py-2.5 px-4 rounded-2xl text-xs font-bold text-[#1F140E] flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Planejar atividade livre</span>
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
