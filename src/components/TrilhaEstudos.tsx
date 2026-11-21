'use client';

import React, { useState } from 'react';
import { StudyTask, CategoryType, TaskStatus, MonthModule, TaskSubtask } from '@/types';
import {
  CheckCircle2,
  Clock,
  Circle,
  Plus,
  ChevronDown,
  Search,
  ExternalLink,
  Edit3,
  Trash2,
  ListTodo,
  Check,
  X,
  Code2,
  FileCode,
  Layers,
  Coffee,
  Terminal,
  Briefcase,
  Sparkles,
  BookOpen,
  RotateCcw,
  CheckSquare,
  AlertTriangle,
  ArrowRight,
  Target,
  MoreHorizontal,
} from 'lucide-react';
import { triggerHaptic } from '@/utils/haptics';
import { INITIAL_TASKS_SEED } from '@/lib/storage';
import { DEFAULT_TASKS_SEED } from '@/lib/default-curriculum';

interface TrilhaEstudosProps {
  tasks: StudyTask[];
  months: MonthModule[];
  onToggleStatus: (taskId: string, newStatus: TaskStatus) => void;
  onBatchCompleteMonth?: (monthNumber: number, markCompleted: boolean) => void;
  onAddTask: (task: Omit<StudyTask, 'id'>) => void;
  onEditTask: (task: StudyTask) => void;
  onDeleteTask: (taskId: string) => void;
  onReorderTask?: (taskId: string, direction: 'up' | 'down') => void;
  onToggleSubtask: (taskId: string, subtaskId: string) => void;
  onEditMonth: (month: MonthModule) => void;
  onAddMonth?: (month: MonthModule) => void;
  onDeleteMonth: (monthNumber: number, moveToMonth?: number) => Promise<void>;
  onBatchTaskAction?: (
    taskIds: string[],
    action: 'delete' | 'move' | 'complete' | 'incomplete',
    targetMonth?: number
  ) => Promise<void>;
  onResetCurriculum?: () => Promise<void>;
}

const CATEGORY_LABELS: Record<CategoryType, { label: string; color: string; icon: any }> = {
  javascript: { label: 'JavaScript', color: 'bg-amber-100 text-amber-950 border-amber-300 font-bold', icon: Code2 },
  typescript: { label: 'TypeScript', color: 'bg-blue-100 text-blue-950 border-blue-300 font-bold', icon: FileCode },
  nextjs: { label: 'Next.js', color: 'bg-stone-200 text-stone-950 border-stone-400 font-bold', icon: Layers },
  java: { label: 'Java', color: 'bg-orange-100 text-orange-950 border-orange-300 font-bold', icon: Coffee },
  devops: { label: 'DevOps', color: 'bg-teal-100 text-teal-950 border-teal-300 font-bold', icon: Terminal },
  carreira: { label: 'Carreira', color: 'bg-rose-100 text-rose-950 border-rose-300 font-bold', icon: Briefcase },
  buffer: { label: '🌿 Buffer', color: 'bg-emerald-100 text-emerald-950 border-emerald-300 font-bold', icon: Sparkles },
  geral: { label: 'Geral', color: 'bg-purple-100 text-purple-950 border-purple-300 font-bold', icon: BookOpen },
};

export function TrilhaEstudos({
  tasks,
  months,
  onToggleStatus,
  onBatchCompleteMonth,
  onAddTask,
  onEditTask,
  onDeleteTask,
  onToggleSubtask,
  onEditMonth,
  onAddMonth,
  onDeleteMonth,
  onBatchTaskAction,
  onResetCurriculum,
}: TrilhaEstudosProps) {
  const [selectedMonth, setSelectedMonth] = useState<number>(months[0]?.month || 1);
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedTaskId, setExpandedTaskId] = useState<string | null>(null);

  // Modo Seleção em Lote
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedTaskIds, setSelectedTaskIds] = useState<string[]>([]);
  const [batchTargetMonth, setBatchTargetMonth] = useState<number>(months[0]?.month || 1);

  // Estados de Cabeçalho Enxuto e Menus Táteis
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isActionsMenuOpen, setIsActionsMenuOpen] = useState(false);
  const [openMenuTaskId, setOpenMenuTaskId] = useState<string | null>(null);
  const [swipedTaskId, setSwipedTaskId] = useState<string | null>(null);
  const touchStartRef = React.useRef<{ id: string; x: number; y: number } | null>(null);
  const actionsMenuRef = React.useRef<HTMLDivElement>(null);

  // Controle de overflow/scroll da barra de abas de meses
  const monthsScrollRef = React.useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const checkMonthsScroll = React.useCallback(() => {
    const el = monthsScrollRef.current;
    if (!el) return;
    const { scrollLeft, scrollWidth, clientWidth } = el;
    setCanScrollLeft(scrollLeft > 2);
    setCanScrollRight(scrollWidth > clientWidth && scrollLeft + clientWidth < scrollWidth - 4);
  }, []);

  React.useEffect(() => {
    checkMonthsScroll();
    const el = monthsScrollRef.current;
    if (!el) return;
    el.addEventListener('scroll', checkMonthsScroll, { passive: true });
    window.addEventListener('resize', checkMonthsScroll);
    return () => {
      el.removeEventListener('scroll', checkMonthsScroll);
      window.removeEventListener('resize', checkMonthsScroll);
    };
  }, [checkMonthsScroll, months.length]);

  React.useEffect(() => {
    function handleClickOutside(event: MouseEvent | TouchEvent) {
      if (actionsMenuRef.current && !actionsMenuRef.current.contains(event.target as Node)) {
        setIsActionsMenuOpen(false);
      }
      // Fecha menu de linha de tarefa se clicar fora
      const target = event.target as HTMLElement;
      if (!target.closest('[data-task-menu]')) {
        setOpenMenuTaskId(null);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, []);

  // Modais de Edição / Criação
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<StudyTask | null>(null);
  const [editingMonthData, setEditingMonthData] = useState<MonthModule | null>(null);
  const [isNewMonthModalOpen, setIsNewMonthModalOpen] = useState(false);

  // Modal de Exclusão de Módulo
  const [isDeleteModuleConfirmOpen, setIsDeleteModuleConfirmOpen] = useState(false);
  const [deleteModuleChoice, setDeleteModuleChoice] = useState<'move_tasks' | 'delete_all'>('delete_all');
  const [deleteModuleTargetMonth, setDeleteModuleTargetMonth] = useState<number>(
    months.find((m) => m.month !== selectedMonth)?.month || 1
  );
  const [isDeletingModuleLoading, setIsDeletingModuleLoading] = useState(false);

  // Modal de Restauração de Trilha
  const [isResetConfirmOpen, setIsResetConfirmOpen] = useState(false);
  const [isResettingLoading, setIsResettingLoading] = useState(false);

  // Form states nova aula
  const [newTitle, setNewTitle] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newCategory, setNewCategory] = useState<CategoryType>('javascript');
  const [newWeek, setNewWeek] = useState<number>(1);
  const [newEstimatedHours, setNewEstimatedHours] = useState<number>(2);

  // Form states novo mês
  const [newMonthTitle, setNewMonthTitle] = useState('');
  const [newMonthSubtitle, setNewMonthSubtitle] = useState('');
  const [newMonthWeeks, setNewMonthWeeks] = useState('');
  const [newMonthFocus, setNewMonthFocus] = useState('');
  const [newMonthMilestone, setNewMonthMilestone] = useState('');

  // Subtarefa temporária no modal de edição de aula
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('');

  // Se o mês selecionado não existir mais na lista e houver meses, sincroniza
  const currentMonthData =
    months.find((m) => m.month === selectedMonth) ||
    months[0] || {
      month: selectedMonth,
      title: `Mês ${selectedMonth}`,
      subtitle: 'Módulo de estudos',
      weeks: 'Semanas',
      focus: 'Conteúdo focado',
      milestone: 'Prática e entrega',
    };

  // Tarefas do mês atual
  const monthTasks = tasks
    .filter((t) => t.month === currentMonthData.month)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  // Mês ativo de estudo no plano geral (primeiro mês que contém tarefas não concluídas)
  const activeStudyMonth =
    tasks.find((t) => t.status !== 'completed')?.month ?? months[0]?.month ?? 1;

  const completedCount = monthTasks.filter((t) => t.status === 'completed').length;
  const totalCount = monthTasks.length;
  const monthPercent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  // Filtradas por busca
  const filteredTasks = monthTasks.filter((task) => {
    if (!searchQuery.trim()) return true;
    const query = searchQuery.toLowerCase();
    return (
      task.title.toLowerCase().includes(query) ||
      task.description.toLowerCase().includes(query)
    );
  });

  // Agrupamento de aulas: pendentes e em andamento primeiro; concluídas agrupadas
  const activeTasks = filteredTasks.filter((t) => t.status !== 'completed');
  const completedTasks = filteredTasks.filter((t) => t.status === 'completed');
  const [isCompletedGroupOpen, setIsCompletedGroupOpen] = useState(false);

  // Exibir tag de tecnologia somente quando houver mistura no mesmo módulo
  const uniqueCategories = Array.from(new Set(monthTasks.map((t) => t.category).filter(Boolean)));
  const hasMixedCategories = uniqueCategories.length > 1;

  // Formatação de horas: "3h46 de 2h" só quando houver horas gastas; concluída sem horas não mostra "0h / 2h"
  const formatTaskHours = (spentHours?: number, estimatedHours?: number, isCompleted?: boolean): string | null => {
    if (spentHours && spentHours > 0) {
      const h = Math.floor(spentHours);
      const m = Math.round((spentHours - h) * 60);
      const spentStr = m === 0 ? `${h}h` : h === 0 ? `${m}min` : `${h}h${String(m).padStart(2, '0')}`;
      return estimatedHours ? `${spentStr} de ${estimatedHours}h` : spentStr;
    }
    if (isCompleted) {
      return null;
    }
    if (estimatedHours && estimatedHours > 0) {
      return `${estimatedHours}h estimadas`;
    }
    return null;
  };

  // Sugestões da Trilha (aulas do template que ainda NÃO foram salvas na conta do usuário)
  const monthTemplates = React.useMemo(() => {
    const list: StudyTask[] = [...INITIAL_TASKS_SEED];
    for (const def of DEFAULT_TASKS_SEED) {
      if (!list.some((t) => t.month === def.month && t.title.trim().toLowerCase() === def.title.trim().toLowerCase())) {
        list.push({
          id: `def_${def.month}_${def.week}_${def.order}`,
          month: def.month,
          week: def.week,
          category: def.category as CategoryType,
          title: def.title,
          description: def.description,
          status: 'pending',
          order: def.order,
          estimatedHours: def.estimatedHours,
          spentHours: 0,
          subtasks: def.subtasks
            ? def.subtasks.map((st, i) => ({ id: `st_${i}`, title: st.title, completed: false }))
            : [],
          isCustom: false,
        });
      }
    }
    return list.filter((t) => t.month === currentMonthData.month);
  }, [currentMonthData.month]);

  const suggestedTasks = React.useMemo(() => {
    return monthTemplates.filter((template) => {
      const alreadySaved = monthTasks.some((saved) => {
        const savedTitle = saved.title.trim().toLowerCase();
        const tmplTitle = template.title.trim().toLowerCase();
        return (
          saved.id === template.id ||
          saved.id.startsWith(template.id) ||
          saved.templateKey === template.id ||
          savedTitle === tmplTitle
        );
      });
      return !alreadySaved;
    });
  }, [monthTemplates, monthTasks]);

  const handleAddSuggested = (sug: StudyTask) => {
    triggerHaptic(15);
    onAddTask({
      title: sug.title,
      description: sug.description,
      month: sug.month,
      week: typeof sug.week === 'number' ? sug.week : parseInt(String(sug.week).replace(/\D/g, '') || '1', 10),
      category: sug.category,
      status: 'pending',
      estimatedHours: sug.estimatedHours || 2,
      spentHours: 0,
      subtasks: sug.subtasks ? sug.subtasks.map((st, idx) => ({ id: st.id || `sub-${Date.now()}-${idx}`, title: st.title, completed: false })) : [],
      isCustom: false,
      userEdited: false,
      templateKey: sug.id,
      order: monthTasks.length + 1,
    });
  };

  const handleNextStatus = (current: TaskStatus): TaskStatus => {
    if (current === 'pending') return 'in_progress';
    if (current === 'in_progress') return 'completed';
    return 'pending';
  };

  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    onAddTask({
      title: newTitle.trim(),
      description: newDescription.trim() || 'Aula ou exercício de estudo.',
      month: currentMonthData.month,
      week: newWeek,
      category: newCategory,
      status: 'pending',
      estimatedHours: newEstimatedHours,
      spentHours: 0,
      subtasks: [],
      isCustom: true,
      order: monthTasks.length + 1,
    });

    setNewTitle('');
    setNewDescription('');
    setIsAddModalOpen(false);
  };

  const handleCreateMonth = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMonthTitle.trim() || !onAddMonth) return;

    const nextMonthNum = months.length > 0 ? Math.max(...months.map((m) => m.month)) + 1 : 1;
    onAddMonth({
      month: nextMonthNum,
      title: newMonthTitle.trim(),
      subtitle: newMonthSubtitle.trim() || `Módulo ${nextMonthNum}`,
      weeks: newMonthWeeks.trim() || `Semanas ${nextMonthNum * 4 - 3} a ${nextMonthNum * 4}`,
      focus: newMonthFocus.trim() || 'Estudos personalizados.',
      milestone: newMonthMilestone.trim() || 'Concluir tarefas do módulo.',
    });

    setSelectedMonth(nextMonthNum);
    setNewMonthTitle('');
    setNewMonthSubtitle('');
    setNewMonthWeeks('');
    setNewMonthFocus('');
    setNewMonthMilestone('');
    setIsNewMonthModalOpen(false);
  };

  const handleExecuteDeleteMonth = async () => {
    if (!editingMonthData) return;
    setIsDeletingModuleLoading(true);

    try {
      const monthNum = editingMonthData.month;
      const targetMove =
        deleteModuleChoice === 'move_tasks' ? deleteModuleTargetMonth : undefined;

      // Chama a deleção no pai (banco + estado)
      await onDeleteMonth(monthNum, targetMove);

      // Fecha modais
      setIsDeleteModuleConfirmOpen(false);
      setEditingMonthData(null);

      // Atualiza seleção para módulo vizinho
      const remainingMonths = months.filter((m) => m.month !== monthNum);
      if (remainingMonths.length > 0) {
        // Encontra o vizinho mais próximo
        const prev = remainingMonths.filter((m) => m.month < monthNum).pop();
        const next = remainingMonths.find((m) => m.month > monthNum);
        const neighbor = prev ? prev.month : next ? next.month : remainingMonths[0].month;
        setSelectedMonth(neighbor);
      }
    } finally {
      setIsDeletingModuleLoading(false);
    }
  };

  // Handlers do Modo Seleção em Lote
  const toggleSelectTask = (taskId: string) => {
    setSelectedTaskIds((prev) =>
      prev.includes(taskId) ? prev.filter((id) => id !== taskId) : [...prev, taskId]
    );
  };

  const handleBatchMarkCompleted = async () => {
    if (!onBatchTaskAction || selectedTaskIds.length === 0) return;
    await onBatchTaskAction(selectedTaskIds, 'complete');
    setSelectedTaskIds([]);
    setIsSelectionMode(false);
  };

  const handleBatchMarkPending = async () => {
    if (!onBatchTaskAction || selectedTaskIds.length === 0) return;
    await onBatchTaskAction(selectedTaskIds, 'incomplete');
    setSelectedTaskIds([]);
    setIsSelectionMode(false);
  };

  const handleBatchMove = async () => {
    if (!onBatchTaskAction || selectedTaskIds.length === 0) return;
    await onBatchTaskAction(selectedTaskIds, 'move', batchTargetMonth);
    setSelectedTaskIds([]);
    setIsSelectionMode(false);
  };

  const handleBatchDelete = async () => {
    if (!onBatchTaskAction || selectedTaskIds.length === 0) return;
    if (
      !confirm(
        `Tem certeza que deseja excluir permanentemente as ${selectedTaskIds.length} aulas selecionadas?`
      )
    ) {
      return;
    }
    await onBatchTaskAction(selectedTaskIds, 'delete');
    setSelectedTaskIds([]);
    setIsSelectionMode(false);
  };

  // =========================================================================
  // ESTADO VAZIO: SE O ÚLTIMO MÓDULO FOR EXCLUÍDO
  // =========================================================================
  if (months.length === 0) {
    return (
      <div className="bg-card rounded-3xl p-6 sm:p-10 border border-surface-border text-center space-y-4 max-w-lg mx-auto shadow-tactile my-8 animate-in fade-in">
        <div className="w-14 h-14 rounded-2xl bg-terracotta/10 text-terracotta flex items-center justify-center mx-auto border border-terracotta/20">
          <BookOpen className="w-7 h-7" />
        </div>
        <div>
          <h3 className="text-lg sm:text-xl font-extrabold text-coffee">
            Nenhum módulo ou mês cadastrado
          </h3>
          <p className="text-xs sm:text-sm text-coffee-muted mt-1 leading-relaxed">
            Você excluiu todos os módulos da sua trilha. Você pode criar um novo módulo personalizado ou restaurar a trilha padrão oficial de 6 meses.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-4">
          <button
            onClick={() => setIsNewMonthModalOpen(true)}
            className="btn-tactile w-full sm:w-auto px-5 py-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 min-h-[44px] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Criar Novo Módulo
          </button>
          {onResetCurriculum && (
            <button
              onClick={() => setIsResetConfirmOpen(true)}
              className="btn-secondary-tactile w-full sm:w-auto px-5 py-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 min-h-[44px] cursor-pointer"
            >
              <RotateCcw className="w-4 h-4 text-terracotta" />
              Restaurar Trilha Padrão
            </button>
          )}
        </div>

        {/* Modal de confirmação da restauração */}
        {isResetConfirmOpen && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-card w-full max-w-md rounded-3xl border border-surface-border shadow-2xl p-6 space-y-4 text-left">
              <div className="w-10 h-10 rounded-2xl bg-terracotta/10 text-terracotta flex items-center justify-center border border-terracotta/20">
                <RotateCcw className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-base font-extrabold text-coffee">
                  Restaurar Trilha Padrão (Modo 100% Aditivo)?
                </h4>
                <p className="text-xs text-coffee-muted mt-1 leading-relaxed">
                  Isso irá adicionar os módulos e aulas recomendados que estão ausentes. Suas aulas criadas, editadas, anotações e horas de estudo NÃO serão alteradas.
                </p>
              </div>
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-surface-border">
                <button
                  type="button"
                  disabled={isResettingLoading}
                  onClick={() => setIsResetConfirmOpen(false)}
                  className="btn-secondary-tactile px-4 py-2.5 rounded-xl text-xs font-bold min-h-[44px]"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={isResettingLoading}
                  onClick={async () => {
                    setIsResettingLoading(true);
                    try {
                      if (onResetCurriculum) await onResetCurriculum();
                      setIsResetConfirmOpen(false);
                    } finally {
                      setIsResettingLoading(false);
                    }
                  }}
                  className="btn-tactile px-5 py-2.5 rounded-xl text-xs font-bold min-h-[44px]"
                >
                  {isResettingLoading ? 'Restaurando...' : 'Confirmar e Restaurar'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Modal Novo Módulo */}
        {isNewMonthModalOpen && (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
            <div className="bg-card w-full max-w-md rounded-3xl border border-surface-border shadow-2xl p-5 sm:p-6 space-y-4 my-auto text-left">
              <div className="flex items-center justify-between border-b border-surface-border pb-3">
                <h4 className="text-base font-bold text-coffee flex items-center gap-2">
                  <Plus className="w-4 h-4 text-terracotta" />
                  Criar Primeiro Módulo
                </h4>
                <button
                  onClick={() => setIsNewMonthModalOpen(false)}
                  className="text-coffee-faint hover:text-coffee p-1 min-h-[44px] min-w-[44px] flex items-center justify-center"
                >
                  ✕
                </button>
              </div>
              <form onSubmit={handleCreateMonth} className="space-y-3 text-xs sm:text-sm">
                <div>
                  <label className="block font-bold text-coffee mb-1">Título do Módulo:</label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Módulo 1: Fundamentos de Web"
                    value={newMonthTitle}
                    onChange={(e) => setNewMonthTitle(e.target.value)}
                    className="w-full px-3 py-2.5 bg-canvas rounded-xl border border-surface-border text-coffee font-medium min-h-[44px]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-coffee mb-1">Foco Técnico:</label>
                  <input
                    type="text"
                    placeholder="Ex: HTML, CSS, JavaScript Moderno"
                    value={newMonthFocus}
                    onChange={(e) => setNewMonthFocus(e.target.value)}
                    className="w-full px-3 py-2.5 bg-canvas rounded-xl border border-surface-border text-coffee font-medium min-h-[44px]"
                  />
                </div>
                <div className="flex items-center justify-end gap-2 pt-2 border-t border-surface-border">
                  <button
                    type="button"
                    onClick={() => setIsNewMonthModalOpen(false)}
                    className="btn-secondary-tactile px-4 py-2.5 rounded-xl text-xs font-bold min-h-[44px]"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="btn-tactile px-5 py-2.5 rounded-xl text-xs font-bold min-h-[44px]"
                  >
                    Criar Módulo
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* =========================================================================
          CABEÇALHO: SELETOR DE MÓDULOS / MESES
          ========================================================================= */}
      <div className="bg-[#FAF7F2] rounded-3xl p-4 sm:p-5 border border-[#E8E1D7] shadow-xs space-y-2.5 relative overflow-hidden transition-all">
        {/* Decoração sutil de calor de linho/terracota no canto */}
        <div className="absolute top-0 right-0 w-36 h-36 bg-gradient-to-bl from-[#C85A17]/[0.045] to-transparent rounded-bl-full pointer-events-none" />
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs sm:text-sm font-bold text-coffee truncate">
            Módulos
          </span>

          <button
            onClick={() => setIsNewMonthModalOpen(true)}
            className="btn-secondary-tactile w-9 h-9 rounded-xl text-terracotta flex items-center justify-center cursor-pointer shrink-0 min-h-[44px] min-w-[44px]"
            title="Criar Novo Módulo"
            aria-label="Criar Novo Módulo"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        {/* Chips de Módulos com Scroll Horizontal e Indicador Condicional de Continuidade */}
        <div className="relative">
          {canScrollLeft && (
            <div className="pointer-events-none absolute left-0 top-0 bottom-1 w-6 bg-gradient-to-r from-[#FAF7F2] to-transparent z-10" />
          )}
          <div
            ref={monthsScrollRef}
            className="flex gap-2 overflow-x-auto pb-1 px-0.5 pr-4 scrollbar-none scroll-smooth"
          >
            {months.map((mod) => {
              const isSelected = mod.month === currentMonthData.month;
              const isCurrentStudyMonth = mod.month === activeStudyMonth;
              const mTasks = tasks.filter((t) => t.month === mod.month);
              const comp = mTasks.filter((t) => t.status === 'completed').length;
              const tot = mTasks.length;
              const isMonthCompleted = tot > 0 && comp === tot;

              return (
                <button
                  key={mod.month}
                  type="button"
                  onClick={() => {
                    setSelectedMonth(mod.month);
                    if (isSelectionMode) setSelectedTaskIds([]);
                  }}
                  className={`px-3 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap flex items-center gap-1.5 flex-shrink-0 cursor-pointer min-h-[44px] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C85A17] focus-visible:ring-offset-1 press ${
                    isSelected
                      ? 'btn-tactile shadow-xs text-white'
                      : isCurrentStudyMonth
                      ? 'bg-[#F4ECE1] border-2 border-[#C85A17]/60 text-[#1F140E] hover:border-[#C85A17]'
                      : 'btn-secondary-tactile text-coffee'
                  }`}
                >
                  <span>Mês {mod.month}</span>
                  <span
                    className={`text-[11px] font-mono tabular-nums ${
                      isSelected ? 'text-white/85' : 'text-coffee-muted'
                    }`}
                  >
                    ({comp}/{tot})
                  </span>
                  {isMonthCompleted && (
                    <Check
                      className={`w-3.5 h-3.5 shrink-0 stroke-[2.5] ${
                        isSelected ? 'text-white' : 'text-emerald-700'
                      }`}
                      aria-label="Módulo 100% concluído"
                    />
                  )}
                </button>
              );
            })}
          </div>
          {/* Indicador de continuidade exibido estritamente quando há overflow à direita */}
          {canScrollRight && (
            <div className="pointer-events-none absolute right-0 top-0 bottom-1 w-8 bg-gradient-to-l from-[#FAF7F2] to-transparent z-10" />
          )}
        </div>
      </div>

      {/* =========================================================================
          CABEÇALHO ENXUTO DO MÊS ATUAL (STICKY AO ROLAR A LISTA)
          ========================================================================= */}
      <div className="sticky top-14 sm:top-16 z-20 bg-[#FAF7F2]/95 backdrop-blur-md rounded-3xl p-4 sm:p-5 border border-[#E8E1D7] shadow-xs space-y-3 relative transition-all">
        {/* Decoração sutil de calor de linho/terracota no canto (isolada para não cortar menus com overflow-hidden) */}
        <div className="absolute inset-0 rounded-3xl overflow-hidden pointer-events-none">
          <div className="absolute top-0 right-0 w-40 h-40 bg-gradient-to-bl from-[#C85A17]/[0.05] to-transparent rounded-bl-full" />
        </div>
        {/* LINHA 1: CABEÇALHO DO MÓDULO (MÊS N COMO TÍTULO PEQUENO + NOME EDITADO ABAIXO) */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-bold text-[#C85A17] uppercase tracking-wider">
                Mês {currentMonthData.month}
              </span>
              {currentMonthData.weeks && (
                <span className="text-[11px] font-medium text-coffee-muted">
                  · {currentMonthData.weeks}
                </span>
              )}
            </div>
            <h2 className="text-base sm:text-lg font-bold text-coffee leading-tight truncate mt-0.5">
              {currentMonthData.title}
            </h2>
          </div>

          {/* Toggle de Detalhes do Módulo (texto "Detalhes" que expande foco e marco) */}
          {(currentMonthData.subtitle || currentMonthData.focus || currentMonthData.milestone) && (
            <button
              type="button"
              onClick={() => setIsDetailsOpen(!isDetailsOpen)}
              className="btn-secondary-tactile px-3 py-1.5 rounded-xl text-xs font-bold text-coffee-muted hover:text-coffee flex items-center gap-1.5 cursor-pointer shrink-0 min-h-[38px] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C85A17] press"
              title={isDetailsOpen ? 'Recolher detalhes do módulo' : 'Ver foco e marco do módulo'}
              aria-expanded={isDetailsOpen}
            >
              <span>Detalhes</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-200 ${
                  isDetailsOpen ? 'rotate-180' : ''
                }`}
              />
            </button>
          )}
        </div>

        {/* BLOCO RECOLHIDO: DETALHES DO MÓDULO (EXPANDE AO TOCAR) */}
        {isDetailsOpen && (
          <div className="w-full space-y-1.5 text-xs bg-canvas/80 p-3 rounded-xl border border-surface-border/80 animate-in fade-in slide-in-from-top-1">
            {currentMonthData.subtitle && (
              <p className="font-semibold text-coffee-muted leading-relaxed">
                {currentMonthData.subtitle}
              </p>
            )}

            {currentMonthData.focus && (
              <p className="text-coffee/90 leading-relaxed">
                <strong className="text-coffee font-bold">Foco:</strong> {currentMonthData.focus}
              </p>
            )}

            {currentMonthData.milestone && (
              <div className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-500/10 border border-amber-500/20 rounded-xl font-medium text-amber-950 mt-1">
                <Target className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                <span className="leading-snug">
                  <strong className="text-amber-900 font-bold">Marco:</strong> {currentMonthData.milestone}
                </span>
              </div>
            )}
          </div>
        )}

        {/* BARRA DE PROGRESSO ENXUTA */}
        <div className="space-y-1">
          <div className="flex justify-between text-xs font-bold">
            <span className="text-coffee-muted font-medium">Progresso do Módulo:</span>
            <span className="font-mono text-terracotta">
              {monthPercent}% ({completedCount}/{totalCount} concluídas)
            </span>
          </div>
          <div className="w-full h-2 bg-canvas rounded-full overflow-hidden border border-surface-border">
            <div
              className="h-full bg-gradient-to-r from-terracotta to-[#8E3608] rounded-full transition-all duration-500"
              style={{ width: `${Math.max(2, monthPercent)}%` }}
            />
          </div>
        </div>

        {/* LINHA DE AÇÕES: NOVA AULA EM DESTAQUE + BUSCA + MENU ⋯ */}
        <div className="flex items-center justify-between gap-2 pt-0.5">
          {/* Botão Nova Aula em Destaque (sem truncar) */}
          <button
            onClick={() => setIsAddModalOpen(true)}
            className="btn-tactile px-3.5 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 min-h-[44px] cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>Nova Aula</span>
          </button>

          <div className="flex items-center gap-2">
            {/* Ícone de Busca que Expande */}
            <button
              type="button"
              onClick={() => setIsSearchOpen(!isSearchOpen)}
              className={`btn-secondary-tactile p-2 rounded-xl text-xs font-bold flex items-center justify-center min-h-[44px] min-w-[44px] cursor-pointer ${
                isSearchOpen || searchQuery
                  ? '!border-terracotta !text-terracotta bg-terracotta/5'
                  : 'text-coffee-muted hover:text-coffee'
              }`}
              title="Buscar aula ou tópico"
              aria-label="Buscar aula ou tópico"
            >
              <Search className="w-4 h-4" />
            </button>

            {/* Menu "⋯" com Ações Secundárias */}
            <div className="relative" ref={actionsMenuRef}>
              <button
                type="button"
                onClick={() => setIsActionsMenuOpen(!isActionsMenuOpen)}
                className="btn-secondary-tactile p-2 rounded-xl text-coffee font-bold flex items-center justify-center min-h-[44px] min-w-[44px] cursor-pointer"
                title="Mais opções do módulo"
                aria-label="Mais opções do módulo"
                aria-expanded={isActionsMenuOpen}
              >
                <MoreHorizontal className="w-5 h-5" />
              </button>

              {/* Popover Tátil do Menu ⋯ */}
              {isActionsMenuOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-card border border-surface-border rounded-2xl shadow-tactile p-1.5 z-50 animate-in fade-in slide-in-from-top-2 space-y-1">
                  {/* Opção Selecionar (só se houver aulas) */}
                  {totalCount > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsActionsMenuOpen(false);
                        setIsSelectionMode(!isSelectionMode);
                        setSelectedTaskIds([]);
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-bold text-coffee hover:bg-canvas cursor-pointer min-h-[44px] text-left transition-colors"
                    >
                      <CheckSquare className="w-4 h-4 text-terracotta shrink-0" />
                      <span>{isSelectionMode ? 'Sair do Modo Seleção' : 'Selecionar Aulas em Lote'}</span>
                    </button>
                  )}

                  {/* Opção Já Estudado / Desmarcar (só se houver aulas) */}
                  {onBatchCompleteMonth && totalCount > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsActionsMenuOpen(false);
                        onBatchCompleteMonth(currentMonthData.month, completedCount < totalCount);
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-bold text-coffee hover:bg-canvas cursor-pointer min-h-[44px] text-left transition-colors"
                    >
                      {completedCount === totalCount ? (
                        <>
                          <RotateCcw className="w-4 h-4 text-coffee-muted shrink-0" />
                          <span>Desmarcar Mês Completo</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                          <span>Marcar Mês como Estudado</span>
                        </>
                      )}
                    </button>
                  )}

                  {/* Opção Editar Módulo */}
                  <button
                    type="button"
                    onClick={() => {
                      setIsActionsMenuOpen(false);
                      setEditingMonthData({ ...currentMonthData });
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-bold text-coffee hover:bg-canvas cursor-pointer min-h-[44px] text-left transition-colors"
                  >
                    <Edit3 className="w-4 h-4 text-coffee-muted shrink-0" />
                    <span>Editar Detalhes do Módulo</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* CAMPO DE BUSCA (RECOLHIDO POR PADRÃO: CLIQUE NA LUPA PARA EXPANDIR) */}
        {(isSearchOpen || Boolean(searchQuery)) && (
          <div className="relative pt-1 animate-in fade-in">
            <Search className="w-4 h-4 text-coffee-faint absolute left-3 top-3.5 pointer-events-none" />
            <input
              type="text"
              autoFocus={isSearchOpen}
              placeholder="Buscar aula ou tópico..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-8 py-2 bg-canvas rounded-xl border border-surface-border focus:border-terracotta focus:outline-none text-xs text-coffee font-medium min-h-[40px]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-3 text-coffee-muted hover:text-coffee cursor-pointer p-0.5"
                title="Limpar busca"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}

        {/* Barra de Ações em Lote quando modo de seleção estiver ativo */}
        {isSelectionMode && (
          <div className="bg-canvas border border-surface-border rounded-2xl p-3 sm:p-4 shadow-sm space-y-3 animate-in fade-in">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-coffee">
                <input
                  type="checkbox"
                  checked={
                    filteredTasks.length > 0 &&
                    filteredTasks.every((t) => selectedTaskIds.includes(t.id))
                  }
                  onChange={(e) => {
                    if (e.target.checked) {
                      setSelectedTaskIds(filteredTasks.map((t) => t.id));
                    } else {
                      setSelectedTaskIds([]);
                    }
                  }}
                  className="w-4 h-4 rounded text-terracotta cursor-pointer"
                />
                <span>Selecionar todas ({filteredTasks.length})</span>
              </label>

              <span className="text-xs font-bold font-mono px-2.5 py-1 bg-card rounded-lg border border-surface-border text-terracotta">
                {selectedTaskIds.length} selecionada(s)
              </span>
            </div>

            <div className="flex items-center gap-2 flex-wrap pt-2 border-t border-surface-border">
              <button
                type="button"
                disabled={selectedTaskIds.length === 0}
                onClick={handleBatchMarkCompleted}
                className="btn-secondary-tactile px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 text-emerald-800 border-emerald-300 hover:bg-emerald-50 disabled:opacity-40 min-h-[44px] cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>Concluir</span>
              </button>

              <button
                type="button"
                disabled={selectedTaskIds.length === 0}
                onClick={handleBatchMarkPending}
                className="btn-secondary-tactile px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 text-coffee-muted disabled:opacity-40 min-h-[44px] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Pendente</span>
              </button>

              {months.length > 1 && (
                <div className="flex items-center gap-1.5">
                  <select
                    value={batchTargetMonth}
                    onChange={(e) => setBatchTargetMonth(Number(e.target.value))}
                    className="px-2.5 py-2 bg-white rounded-xl border border-surface-border text-xs font-bold text-coffee min-h-[44px]"
                  >
                    {months.map((m) => (
                      <option key={m.month} value={m.month}>
                        {m.title.split(':')[0] || `Mês ${m.month}`}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={selectedTaskIds.length === 0}
                    onClick={handleBatchMove}
                    className="btn-secondary-tactile px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1 text-terracotta border-terracotta/30 disabled:opacity-40 min-h-[44px] cursor-pointer"
                  >
                    <ArrowRight className="w-3.5 h-3.5" />
                    <span>Mover</span>
                  </button>
                </div>
              )}

              <button
                type="button"
                disabled={selectedTaskIds.length === 0}
                onClick={handleBatchDelete}
                className="btn-tactile !bg-red-700 !text-white hover:!bg-red-800 px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 disabled:opacity-40 min-h-[44px] ml-auto cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Excluir ({selectedTaskIds.length})</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* =========================================================================
          LISTA DE AULAS COMPACTA COM DIVISORES FINOS (ESTILO CLOVIN TÁTIL)
          ========================================================================= */}
      {filteredTasks.length === 0 ? (
        <div className="bg-[#FAF7F2] rounded-3xl p-8 sm:p-10 text-center border border-[#E8E1D7] space-y-3.5 shadow-xs relative overflow-hidden transition-all animate-reveal">
          <div className="w-12 h-12 rounded-2xl bg-terracotta/10 text-terracotta flex items-center justify-center mx-auto border border-terracotta/20">
            <BookOpen className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-bold text-coffee">
              Nenhuma aula neste módulo ainda
            </h3>
            <p className="text-xs text-coffee-muted mt-1 max-w-sm mx-auto leading-relaxed">
              {searchQuery
                ? 'Nenhuma aula corresponde aos termos da sua busca.'
                : 'Adicione sua primeira aula ou use as sugestões da trilha para organizar seus estudos.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            className="btn-tactile px-5 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-xs press"
          >
            <Plus className="w-4 h-4" />
            <span>Nova aula</span>
          </button>
        </div>
      ) : (
        <div className="bg-[#FAF7F2] rounded-3xl border border-[#E8E1D7] shadow-xs relative overflow-hidden animate-reveal stagger-2">
          {/* Decoração sutil de calor de linho/terracota no canto (isolada para não cortar menus) */}
          <div className="absolute inset-0 rounded-3xl overflow-hidden pointer-events-none">
            <div className="absolute top-0 right-0 w-44 h-44 bg-gradient-to-bl from-[#C85A17]/[0.04] to-transparent rounded-bl-full" />
          </div>

          {/* Helper de Renderização de Linha de Tarefa */}
          {(() => {
            const renderTaskRow = (task: StudyTask) => {
              const isExpanded = expandedTaskId === task.id;
              const catInfo = CATEGORY_LABELS[task.category] || CATEGORY_LABELS.geral;
              const subtasks = task.subtasks || [];
              const completedSubCount = subtasks.filter((s) => s.completed).length;
              const isSelected = selectedTaskIds.includes(task.id);
              const isMenuOpen = openMenuTaskId === task.id;
              const isSwiped = swipedTaskId === task.id;
              const isCompleted = task.status === 'completed';
              const hoursText = formatTaskHours(task.spentHours, task.estimatedHours, isCompleted);

              return (
                <div
                  key={task.id}
                  className={`relative group transition-all duration-150 hover-task-row press ${
                    isSwiped ? 'overflow-hidden' : 'overflow-visible'
                  } ${isMenuOpen ? 'z-30' : 'z-0'}`}
                  onTouchStart={(e) => {
                    touchStartRef.current = {
                      id: task.id,
                      x: e.touches[0].clientX,
                      y: e.touches[0].clientY,
                    };
                  }}
                  onTouchEnd={(e) => {
                    if (!touchStartRef.current || touchStartRef.current.id !== task.id) return;
                    const deltaX = e.changedTouches[0].clientX - touchStartRef.current.x;
                    const deltaY = Math.abs(e.changedTouches[0].clientY - touchStartRef.current.y);
                    if (deltaX < -50 && deltaY < 35) {
                      setSwipedTaskId(task.id);
                    } else if (deltaX > 40) {
                      setSwipedTaskId(null);
                    }
                    touchStartRef.current = null;
                  }}
                >
                  {/* Ação deslizar para excluir (mobile) */}
                  {isSwiped && (
                    <div className="absolute inset-y-0 right-0 z-10 flex items-center bg-red-600 text-white animate-in slide-in-from-right duration-200">
                      <button
                        type="button"
                        onClick={() => {
                          setSwipedTaskId(null);
                          onDeleteTask(task.id);
                        }}
                        className="px-4 h-full text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                        <span>Excluir</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setSwipedTaskId(null)}
                        className="px-2.5 h-full bg-red-700 text-white/80 text-xs font-bold"
                      >
                        ✕
                      </button>
                    </div>
                  )}

                  {/* Linha Principal Compacta (tocar na linha expande/recolhe) */}
                  <div
                    onClick={() => {
                      if (isSelectionMode) {
                        toggleSelectTask(task.id);
                      } else {
                        setExpandedTaskId(isExpanded ? null : task.id);
                      }
                    }}
                    className="p-3 sm:px-4 sm:py-3 flex items-center justify-between gap-3 cursor-pointer select-none"
                  >
                    {/* Status Checkbox & Título */}
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      {isSelectionMode ? (
                        <div
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleSelectTask(task.id);
                          }}
                          className="flex-shrink-0 cursor-pointer min-h-[40px] min-w-[40px] flex items-center justify-center -ml-1"
                        >
                          <div
                            className={`w-5 h-5 rounded-lg border-2 flex items-center justify-center transition-all ${
                              isSelected
                                ? 'bg-terracotta border-terracotta text-white'
                                : 'border-coffee-muted/40 bg-white hover:border-terracotta'
                            }`}
                          >
                            {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                          </div>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            const nextSt = handleNextStatus(task.status);
                            if (nextSt === 'completed') triggerHaptic(10);
                            onToggleStatus(task.id, nextSt);
                          }}
                          className="flex-shrink-0 transition-transform active:scale-90 min-h-[40px] min-w-[40px] flex items-center justify-center -ml-1 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C85A17]"
                          title="Alternar status (pendente / ativo / concluído)"
                          aria-label="Alternar status"
                        >
                          {task.status === 'completed' && (
                            <CheckCircle2 className="w-5 h-5 text-emerald-600 fill-emerald-100 stroke-[2] animate-check-icon shrink-0" />
                          )}
                          {task.status === 'in_progress' && (
                            <Clock className="w-5 h-5 text-amber-600 fill-amber-100 animate-pulse shrink-0" />
                          )}
                          {task.status === 'pending' && (
                            <Circle className="w-5 h-5 text-coffee-faint hover:text-terracotta shrink-0" />
                          )}
                        </button>
                      )}

                      {/* Título & Detalhes Discretos em Texto Simples */}
                      <div className="min-w-0 flex-1">
                        <h3
                          className={`text-xs sm:text-sm font-semibold truncate transition-colors duration-200 ${
                            isCompleted
                              ? 'text-[#24211E] line-through decoration-coffee/35'
                              : 'text-coffee'
                          }`}
                        >
                          {task.title}
                        </h3>

                        <div className="flex items-center gap-2 text-[11px] text-coffee-muted font-normal mt-0.5 flex-wrap">
                          {hasMixedCategories && (
                            <>
                              <span className="font-medium text-coffee-muted">{catInfo.label}</span>
                              <span className="text-coffee-faint/60">·</span>
                            </>
                          )}
                          {hoursText && (
                            <>
                              <span className="font-mono text-coffee-muted">{hoursText}</span>
                              {subtasks.length > 0 && <span className="text-coffee-faint/60">·</span>}
                            </>
                          )}
                          {subtasks.length > 0 && (
                            <span className="font-mono text-coffee-muted">
                              {completedSubCount}/{subtasks.length} tópicos
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Ações da Linha: apenas Menu "⋯" único */}
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="flex items-center gap-1 flex-shrink-0"
                    >
                      <div className="relative" data-task-menu>
                        <button
                          type="button"
                          onClick={() => setOpenMenuTaskId(isMenuOpen ? null : task.id)}
                          className="btn-secondary-tactile p-2 rounded-lg text-coffee-muted hover:text-coffee min-h-[38px] min-w-[38px] flex items-center justify-center cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C85A17]"
                          title="Opções da aula"
                          aria-label="Opções da aula"
                        >
                          <MoreHorizontal className="w-4 h-4" />
                        </button>

                        {isMenuOpen && (
                          <div className="absolute right-0 top-full mt-1.5 w-44 bg-card border border-[#E8E1D7] rounded-2xl shadow-xl p-1.5 z-50 animate-in fade-in slide-in-from-top-1 space-y-1">
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuTaskId(null);
                                setEditingTask({ ...task });
                              }}
                              className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold text-coffee hover:bg-[#F7F3EE] text-left cursor-pointer transition-colors"
                            >
                              <Edit3 className="w-3.5 h-3.5 text-terracotta" />
                              <span>Editar Aula</span>
                            </button>

                            {/* Opção Mover para outro mês */}
                            {months.length > 1 && (
                              <div className="pt-1.5 border-t border-[#E8E1D7] px-2 py-1 space-y-1">
                                <span className="text-[10px] font-bold text-coffee-muted uppercase tracking-wider block">
                                  Mover para:
                                </span>
                                <div className="flex flex-wrap gap-1">
                                  {months
                                    .filter((m) => m.month !== task.month)
                                    .map((m) => (
                                      <button
                                        key={m.month}
                                        type="button"
                                        onClick={async (e) => {
                                          e.stopPropagation();
                                          setOpenMenuTaskId(null);
                                          if (onBatchTaskAction) {
                                            await onBatchTaskAction([task.id], 'move', m.month);
                                          }
                                        }}
                                        className="px-2 py-1 bg-white hover:bg-terracotta/10 hover:text-terracotta border border-surface-border rounded-lg text-[10px] font-bold text-coffee cursor-pointer transition-colors"
                                      >
                                        Mês {m.month}
                                      </button>
                                    ))}
                                </div>
                              </div>
                            )}

                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuTaskId(null);
                                onDeleteTask(task.id);
                              }}
                              className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold text-red-700 hover:bg-red-50 text-left cursor-pointer transition-colors border-t border-[#E8E1D7] mt-1 pt-1.5"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Excluir</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Detalhes Expansíveis (Accordion aberto ao tocar na linha) */}
                  {isExpanded && (
                    <div className="px-4 pb-4 pt-1 border-t border-surface-border/60 bg-canvas/40 space-y-3 text-xs">
                      {task.description && (
                        <p className="text-coffee-muted leading-relaxed">
                          {task.description}
                        </p>
                      )}

                      {task.link && (() => {
                        try {
                          const parsedUrl = new URL(task.link);
                          if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') return null;
                          return (
                            <div>
                              <a
                                href={task.link}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-terracotta font-bold flex items-center gap-1 hover:underline inline-flex min-h-[36px]"
                              >
                                <ExternalLink className="w-3.5 h-3.5" /> Abrir Link de Estudo
                              </a>
                            </div>
                          );
                        } catch {
                          return null;
                        }
                      })()}

                      {/* Subtarefas Checklist */}
                      {subtasks.length > 0 && (
                        <div className="bg-card p-3 rounded-xl border border-surface-border space-y-1.5">
                          <span className="font-bold text-coffee flex items-center gap-1">
                            <ListTodo className="w-3.5 h-3.5 text-terracotta" />
                            Checklist da Aula ({completedSubCount}/{subtasks.length}):
                          </span>

                          <div className="space-y-1 pt-1">
                            {subtasks.map((sub) => (
                              <div
                                key={sub.id}
                                onClick={() => onToggleSubtask(task.id, sub.id)}
                                className="flex items-center gap-2 p-1.5 rounded hover:bg-canvas cursor-pointer min-h-[36px]"
                              >
                                <div
                                  className={`w-4 h-4 rounded flex items-center justify-center border ${
                                    sub.completed
                                      ? 'bg-emerald-600 border-emerald-600 text-white'
                                      : 'border-coffee/30 bg-white'
                                  }`}
                                >
                                  {sub.completed && <Check className="w-2.5 h-2.5" />}
                                </div>
                                <span className={sub.completed ? 'line-through text-coffee-muted' : 'text-coffee'}>
                                  {sub.title}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            };

            return (
              <>
                {/* 1. AULAS ATIVAS (PENDENTES E EM ANDAMENTO) */}
                {activeTasks.length > 0 && (
                  <div className="divide-y divide-[#E8E1D7]/70">
                    {activeTasks.map((t) => renderTaskRow(t))}
                  </div>
                )}

                {/* 2. AULAS CONCLUÍDAS (AGRUPADAS EM "CONCLUÍDAS (N)", RECOLHIDAS POR PADRÃO) */}
                {completedTasks.length > 0 && (
                  <div className={activeTasks.length > 0 ? 'border-t border-[#E8E1D7]' : ''}>
                    <button
                      type="button"
                      onClick={() => setIsCompletedGroupOpen(!isCompletedGroupOpen)}
                      className="w-full p-3.5 sm:px-4 flex items-center justify-between text-xs font-bold text-coffee-muted hover:text-coffee bg-[#FAF7F2] hover:bg-[#F4ECE1]/60 transition-colors cursor-pointer select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C85A17]"
                      aria-expanded={isCompletedGroupOpen}
                    >
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 stroke-[2.2]" />
                        <span>Concluídas ({completedTasks.length})</span>
                      </div>
                      <ChevronDown
                        className={`w-4 h-4 transition-transform duration-200 ${
                          isCompletedGroupOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isCompletedGroupOpen && (
                      <div className="divide-y divide-[#E8E1D7]/70 border-t border-[#E8E1D7]/60">
                        {completedTasks.map((t) => renderTaskRow(t))}
                      </div>
                    )}
                  </div>
                )}
              </>
            );
          })()}
        </div>
      )}

      {/* =========================================================================
          BLOCO SEPARADO: SUGESTÕES DA TRILHA (SEM MESCLAGEM SILENCIOSA)
          Aparece somente quando houver aulas do template não salvas no banco.
          Não grava nada no banco sem o clique explícito do usuário.
          ========================================================================= */}
      {suggestedTasks.length > 0 && (
        <section
          aria-labelledby="sugestoes-trilha-heading"
          className="mt-6 pt-5 border-t border-surface-border/70 space-y-3"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
            <div>
              <h4
                id="sugestoes-trilha-heading"
                className="text-xs font-bold text-coffee uppercase tracking-wider flex items-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5 text-terracotta" />
                Sugestões da trilha ({suggestedTasks.length} {suggestedTasks.length === 1 ? 'disponível' : 'disponíveis'})
              </h4>
              <p className="text-[11px] text-coffee-muted mt-0.5">
                Aulas do plano original que ainda não estão salvas na sua conta. Clique em &quot;Adicionar à minha trilha&quot; para incluir.
              </p>
            </div>
          </div>

          <div className="bg-[#FAF7F2] rounded-3xl border border-[#E8E1D7] divide-y divide-[#E8E1D7]/70 overflow-hidden shadow-xs relative">
            <div className="absolute top-0 right-0 w-44 h-44 bg-gradient-to-bl from-[#C85A17]/[0.04] to-transparent rounded-bl-full pointer-events-none" />
            {suggestedTasks.map((sug) => {
              const catInfo = CATEGORY_LABELS[sug.category] || CATEGORY_LABELS.geral;
              return (
                <div
                  key={sug.id}
                  className="p-3 sm:p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 hover:bg-canvas/40 transition-colors"
                >
                  <div className="min-w-0 flex items-start gap-2.5">
                    <div className="w-5 h-5 rounded-full border border-dashed border-coffee/30 flex items-center justify-center shrink-0 mt-0.5 text-coffee-muted">
                      <Plus className="w-3 h-3" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-xs sm:text-sm font-semibold text-coffee block truncate">
                        {sug.title}
                      </span>
                      <div className="flex items-center gap-2 mt-0.5 text-[11px] text-coffee-muted">
                        <span>{sug.estimatedHours}h estimadas</span>
                        <span>•</span>
                        <span className={`px-1.5 py-0.2 rounded text-[10px] font-bold ${catInfo.color}`}>
                          {catInfo.label}
                        </span>
                        {sug.week && (
                          <>
                            <span>•</span>
                            <span>{sug.week}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleAddSuggested(sug)}
                    className="btn-secondary-tactile px-3 py-1.5 rounded-xl text-xs font-bold text-terracotta hover:bg-terracotta hover:text-white flex items-center justify-center gap-1.5 shrink-0 self-end sm:self-center cursor-pointer transition-all min-h-[36px]"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Adicionar à minha trilha</span>
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* =========================================================================
          MODAL ADICIONAR NOVO MÓDULO / MÊS
          ========================================================================= */}
      {isNewMonthModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-card w-full sm:max-w-md rounded-none sm:rounded-3xl border border-surface-border shadow-2xl p-5 sm:p-6 space-y-4 my-auto h-full sm:h-auto overflow-y-auto flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between border-b border-surface-border pb-3 mb-4">
                <h4 className="text-base font-bold text-coffee flex items-center gap-2">
                  <Plus className="w-4 h-4 text-terracotta" />
                  Criar Novo Módulo / Fase
                </h4>
                <button
                  onClick={() => setIsNewMonthModalOpen(false)}
                  className="text-coffee-faint hover:text-coffee p-1 min-h-[44px] min-w-[44px] flex items-center justify-center"
                >
                  ✕
                </button>
              </div>

              <form id="new-month-form" onSubmit={handleCreateMonth} className="space-y-3 text-xs sm:text-sm">
                <div>
                  <label className="block font-bold text-coffee mb-1">Título do Módulo:</label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Módulo 7: IA Generativa & LLMs"
                    value={newMonthTitle}
                    onChange={(e) => setNewMonthTitle(e.target.value)}
                    className="w-full px-3 py-2.5 bg-canvas rounded-xl border border-surface-border text-coffee font-medium min-h-[44px]"
                  />
                </div>

                <div>
                  <label className="block font-bold text-coffee mb-1">Subtítulo:</label>
                  <input
                    type="text"
                    placeholder="Ex: Aplicação prática com Databricks & Neon"
                    value={newMonthSubtitle}
                    onChange={(e) => setNewMonthSubtitle(e.target.value)}
                    className="w-full px-3 py-2.5 bg-canvas rounded-xl border border-surface-border text-coffee font-medium min-h-[44px]"
                  />
                </div>

                <div>
                  <label className="block font-bold text-coffee mb-1">Semanas:</label>
                  <input
                    type="text"
                    placeholder="Ex: Semanas 25 a 28"
                    value={newMonthWeeks}
                    onChange={(e) => setNewMonthWeeks(e.target.value)}
                    className="w-full px-3 py-2.5 bg-canvas rounded-xl border border-surface-border text-coffee font-medium min-h-[44px]"
                  />
                </div>

                <div>
                  <label className="block font-bold text-coffee mb-1">Foco Técnico:</label>
                  <input
                    type="text"
                    placeholder="Ex: Gemini API, LangChain e Prompting"
                    value={newMonthFocus}
                    onChange={(e) => setNewMonthFocus(e.target.value)}
                    className="w-full px-3 py-2.5 bg-canvas rounded-xl border border-surface-border text-coffee font-medium min-h-[44px]"
                  />
                </div>

                <div>
                  <label className="block font-bold text-coffee mb-1">Marco Obrigatório:</label>
                  <input
                    type="text"
                    placeholder="Ex: Agente com streaming publicado e integrado"
                    value={newMonthMilestone}
                    onChange={(e) => setNewMonthMilestone(e.target.value)}
                    className="w-full px-3 py-2.5 bg-canvas rounded-xl border border-surface-border text-coffee font-medium min-h-[44px]"
                  />
                </div>
              </form>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-surface-border mt-4">
              <button
                type="button"
                onClick={() => setIsNewMonthModalOpen(false)}
                className="btn-secondary-tactile px-4 py-2.5 rounded-xl text-xs font-bold min-h-[44px] cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                form="new-month-form"
                className="btn-tactile px-5 py-2.5 rounded-xl text-xs font-bold min-h-[44px] cursor-pointer"
              >
                Criar Módulo
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL ADICIONAR AULA
          ========================================================================= */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-card w-full sm:max-w-lg rounded-none sm:rounded-3xl border border-surface-border shadow-2xl p-5 sm:p-6 space-y-4 my-auto h-full sm:h-auto overflow-y-auto flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between border-b border-surface-border pb-3 mb-4">
                <h3 className="text-base sm:text-lg font-bold text-coffee flex items-center gap-2">
                  <Plus className="w-5 h-5 text-terracotta" />
                  Nova Aula no {currentMonthData.title.split(':')[0] || `Mês ${currentMonthData.month}`}
                </h3>
                <button
                  onClick={() => setIsAddModalOpen(false)}
                  className="text-coffee-faint hover:text-coffee p-1 min-h-[44px] min-w-[44px] flex items-center justify-center"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form id="new-task-form" onSubmit={handleCreateTask} className="space-y-3 text-xs sm:text-sm">
                <div>
                  <label className="block font-bold text-coffee mb-1">Título da Aula:</label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Introdução ao Docker Compose"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    className="w-full px-3 py-2.5 bg-canvas rounded-xl border border-surface-border text-coffee font-medium min-h-[44px]"
                  />
                </div>

                <div>
                  <label className="block font-bold text-coffee mb-1">Descrição / O que estudar:</label>
                  <textarea
                    rows={2}
                    placeholder="Ex: Configurar Postgres local para o projeto..."
                    value={newDescription}
                    onChange={(e) => setNewDescription(e.target.value)}
                    className="w-full px-3 py-2 bg-canvas rounded-xl border border-surface-border text-coffee font-medium resize-none"
                  />
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block font-bold text-coffee mb-1">Categoria:</label>
                    <select
                      value={newCategory}
                      onChange={(e) => setNewCategory(e.target.value as CategoryType)}
                      className="w-full px-2 py-2 bg-canvas rounded-xl border border-surface-border font-medium text-coffee text-xs min-h-[44px]"
                    >
                      <option value="javascript">JavaScript</option>
                      <option value="typescript">TypeScript</option>
                      <option value="nextjs">Next.js</option>
                      <option value="java">Java</option>
                      <option value="devops">DevOps</option>
                      <option value="carreira">Carreira</option>
                      <option value="buffer">Buffer</option>
                      <option value="geral">Geral</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold text-coffee mb-1">Semana:</label>
                    <input
                      type="number"
                      min={1}
                      max={52}
                      value={newWeek}
                      onChange={(e) => setNewWeek(Number(e.target.value))}
                      className="w-full px-2 py-2 bg-canvas rounded-xl border border-surface-border font-mono font-medium text-coffee min-h-[44px]"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-coffee mb-1">Horas Est.:</label>
                    <input
                      type="number"
                      step="0.5"
                      min={0.5}
                      max={40}
                      value={newEstimatedHours}
                      onChange={(e) => setNewEstimatedHours(Number(e.target.value))}
                      className="w-full px-2 py-2 bg-canvas rounded-xl border border-surface-border font-mono font-medium text-coffee min-h-[44px]"
                    />
                  </div>
                </div>
              </form>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-surface-border mt-4">
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="btn-secondary-tactile px-4 py-2.5 rounded-xl text-xs font-bold min-h-[44px] cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                form="new-task-form"
                className="btn-tactile px-5 py-2.5 rounded-xl text-xs font-bold min-h-[44px] cursor-pointer"
              >
                Salvar Aula
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL EDITAR AULA & SUBTAREFAS
          ========================================================================= */}
      {editingTask && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-card w-full sm:max-w-lg rounded-none sm:rounded-3xl border border-surface-border shadow-2xl p-5 sm:p-6 space-y-4 my-auto h-full sm:h-auto overflow-y-auto flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between border-b border-surface-border pb-3 mb-4">
                <h3 className="text-base sm:text-lg font-bold text-coffee flex items-center gap-2">
                  <Edit3 className="w-5 h-5 text-terracotta" />
                  Editar Aula
                </h3>
                <button
                  onClick={() => setEditingTask(null)}
                  className="text-coffee-faint hover:text-coffee min-h-[44px] min-w-[44px] flex items-center justify-center"
                >
                  ✕
                </button>
              </div>

              <form
                id="edit-task-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  onEditTask(editingTask);
                  setEditingTask(null);
                }}
                className="space-y-3 text-xs sm:text-sm"
              >
                <div>
                  <label className="block font-bold text-coffee mb-1">Título:</label>
                  <input
                    type="text"
                    required
                    value={editingTask.title}
                    onChange={(e) => setEditingTask({ ...editingTask, title: e.target.value })}
                    className="w-full px-3 py-2 bg-canvas rounded-xl border border-surface-border text-coffee font-medium min-h-[44px]"
                  />
                </div>

                <div>
                  <label className="block font-bold text-coffee mb-1">Descrição:</label>
                  <textarea
                    rows={2}
                    value={editingTask.description}
                    onChange={(e) => setEditingTask({ ...editingTask, description: e.target.value })}
                    className="w-full px-3 py-2 bg-canvas rounded-xl border border-surface-border text-coffee font-medium resize-none"
                  />
                </div>

                {/* Subtarefas */}
                <div className="bg-canvas p-3 rounded-xl border border-surface-border space-y-2">
                  <span className="font-bold text-coffee block">Checklist / Subtarefas:</span>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Nova subtarefa..."
                      value={newSubtaskTitle}
                      onChange={(e) => setNewSubtaskTitle(e.target.value)}
                      className="flex-1 px-2.5 py-1.5 bg-white rounded-lg border border-surface-border text-xs text-coffee min-h-[38px]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!newSubtaskTitle.trim()) return;
                        const newSub: TaskSubtask = {
                          id: `sub-${Date.now()}`,
                          title: newSubtaskTitle.trim(),
                          completed: false,
                        };
                        setEditingTask({
                          ...editingTask,
                          subtasks: [...(editingTask.subtasks || []), newSub],
                        });
                        setNewSubtaskTitle('');
                      }}
                      className="btn-secondary-tactile px-3 py-1.5 rounded-lg text-xs font-bold min-h-[38px] cursor-pointer"
                    >
                      + Adicionar
                    </button>
                  </div>

                  <div className="space-y-1 max-h-32 overflow-y-auto pt-1">
                    {(editingTask.subtasks || []).map((sub) => (
                      <div
                        key={sub.id}
                        className="flex items-center justify-between p-1.5 bg-white rounded border border-surface-border/60 text-xs"
                      >
                        <span>{sub.title}</span>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingTask({
                              ...editingTask,
                              subtasks: (editingTask.subtasks || []).filter((s) => s.id !== sub.id),
                            });
                          }}
                          className="text-red-500 hover:text-red-700 px-2 py-1 min-h-[32px] cursor-pointer"
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </form>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-surface-border mt-4">
              <button
                type="button"
                onClick={() => setEditingTask(null)}
                className="btn-secondary-tactile px-4 py-2.5 rounded-xl text-xs font-bold min-h-[44px] cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                form="edit-task-form"
                className="btn-tactile px-5 py-2.5 rounded-xl text-xs font-bold min-h-[44px] cursor-pointer"
              >
                Salvar Aula
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL EDITAR MÓDULO (COMPLETO: TÍTULO, SUBTÍTULO, SEMANAS, FOCO, MARCO)
          ========================================================================= */}
      {editingMonthData && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-card w-full sm:max-w-lg rounded-none sm:rounded-3xl border border-surface-border shadow-2xl p-5 sm:p-6 space-y-4 my-auto h-full sm:h-auto overflow-y-auto flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between border-b border-surface-border pb-3 mb-4">
                <h4 className="text-base sm:text-lg font-bold text-coffee flex items-center gap-2">
                  <Edit3 className="w-5 h-5 text-terracotta" />
                  Editar Módulo {editingMonthData.month}
                </h4>
                <button
                  onClick={() => setEditingMonthData(null)}
                  className="text-coffee-faint hover:text-coffee min-h-[44px] min-w-[44px] flex items-center justify-center"
                >
                  ✕
                </button>
              </div>

              <form
                id="edit-month-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  onEditMonth(editingMonthData);
                  setEditingMonthData(null);
                }}
                className="space-y-3 text-xs sm:text-sm"
              >
                <div>
                  <label className="block font-bold text-coffee mb-1">Título do Módulo:</label>
                  <input
                    type="text"
                    required
                    value={editingMonthData.title}
                    onChange={(e) => setEditingMonthData({ ...editingMonthData, title: e.target.value })}
                    className="w-full px-3 py-2 bg-canvas rounded-xl border border-surface-border text-coffee font-medium min-h-[44px]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-coffee mb-1">Subtítulo:</label>
                    <input
                      type="text"
                      placeholder="Ex: Base sólida de JS e DOM"
                      value={editingMonthData.subtitle || ''}
                      onChange={(e) => setEditingMonthData({ ...editingMonthData, subtitle: e.target.value })}
                      className="w-full px-3 py-2 bg-canvas rounded-xl border border-surface-border text-coffee font-medium min-h-[44px]"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-coffee mb-1">Semanas:</label>
                    <input
                      type="text"
                      placeholder="Ex: Semanas 1 a 4"
                      value={editingMonthData.weeks || ''}
                      onChange={(e) => setEditingMonthData({ ...editingMonthData, weeks: e.target.value })}
                      className="w-full px-3 py-2 bg-canvas rounded-xl border border-surface-border text-coffee font-medium min-h-[44px]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-coffee mb-1">Foco Técnico:</label>
                  <textarea
                    rows={2}
                    value={editingMonthData.focus || ''}
                    onChange={(e) => setEditingMonthData({ ...editingMonthData, focus: e.target.value })}
                    className="w-full px-3 py-2 bg-canvas rounded-xl border border-surface-border text-coffee font-medium resize-none"
                    placeholder="Descreva o foco principal do mês..."
                  />
                </div>

                <div>
                  <label className="block font-bold text-coffee mb-1">Marco Obrigatório:</label>
                  <textarea
                    rows={2}
                    value={editingMonthData.milestone || ''}
                    onChange={(e) => setEditingMonthData({ ...editingMonthData, milestone: e.target.value })}
                    className="w-full px-3 py-2 bg-canvas rounded-xl border border-surface-border text-coffee font-medium resize-none"
                    placeholder="Defina a entrega concreta deste módulo..."
                  />
                </div>
              </form>
            </div>

            {/* Rodapé com Exclusão à esquerda e Cancelar/Salvar à direita */}
            <div className="flex items-center justify-between gap-2 pt-3 border-t border-surface-border mt-4 flex-wrap">
              <button
                type="button"
                onClick={() => {
                  const otherMonths = months.filter((m) => m.month !== editingMonthData.month);
                  setDeleteModuleChoice(otherMonths.length > 0 ? 'move_tasks' : 'delete_all');
                  if (otherMonths.length > 0) {
                    setDeleteModuleTargetMonth(otherMonths[0].month);
                  }
                  setIsDeleteModuleConfirmOpen(true);
                }}
                className="btn-secondary-tactile text-red-700 hover:text-red-800 border-red-300 hover:bg-red-50 px-3.5 py-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 min-h-[44px] cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>Excluir Módulo</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditingMonthData(null)}
                  className="btn-secondary-tactile px-4 py-2.5 rounded-xl text-xs font-bold min-h-[44px] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  form="edit-month-form"
                  className="btn-tactile px-5 py-2.5 rounded-xl text-xs font-bold min-h-[44px] cursor-pointer"
                >
                  Salvar Alterações
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL DE CONFIRMAÇÃO TÁTIL: EXCLUSÃO DE MÓDULO & IMPACTO
          ========================================================================= */}
      {isDeleteModuleConfirmOpen && editingMonthData && (() => {
        const tasksInModule = tasks.filter((t) => t.month === editingMonthData.month);
        const totalSubtasksInModule = tasksInModule.reduce(
          (acc, t) => acc + (t.subtasks?.length || 0),
          0
        );
        const otherMonths = months.filter((m) => m.month !== editingMonthData.month);

        return (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
            <div className="bg-card w-full sm:max-w-md rounded-2xl sm:rounded-3xl border border-red-300 shadow-2xl p-5 sm:p-6 space-y-4 my-auto">
              <div className="w-12 h-12 rounded-2xl bg-red-100 text-red-700 flex items-center justify-center border border-red-200">
                <Trash2 className="w-6 h-6" />
              </div>

              <div>
                <h4 className="text-base sm:text-lg font-extrabold text-coffee">
                  Excluir Módulo &quot;{editingMonthData.title}&quot;?
                </h4>
                <p className="text-xs text-coffee-muted mt-1 leading-relaxed">
                  Confirme a exclusão e escolha como gerenciar as aulas existentes neste módulo.
                </p>
              </div>

              {/* Card de Impacto */}
              <div className="p-3.5 bg-red-50 border border-red-200 rounded-2xl text-red-900 text-xs leading-relaxed space-y-1">
                <div className="flex items-center gap-2 font-bold text-red-800">
                  <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                  <span>Impacto da Exclusão:</span>
                </div>
                <p>
                  Este módulo tem <strong>{tasksInModule.length} {tasksInModule.length === 1 ? 'aula' : 'aulas'}</strong> e{' '}
                  <strong>{totalSubtasksInModule} {totalSubtasksInModule === 1 ? 'subtarefa' : 'subtarefas'}</strong>.
                </p>
                <p className="text-[11px] text-red-700/80">
                  (Seus registros históricos do diário que citam essas aulas NÃO serão apagados; apenas o título continuará preservado).
                </p>
              </div>

              {/* Opções de destino das aulas */}
              {otherMonths.length > 0 && tasksInModule.length > 0 ? (
                <div className="space-y-2.5">
                  <label className="block text-xs font-bold text-coffee">
                    Escolha a ação para as {tasksInModule.length} aulas:
                  </label>

                  {/* Opção 1: Mover */}
                  <label
                    onClick={() => setDeleteModuleChoice('move_tasks')}
                    className={`block p-3 rounded-2xl border transition-all cursor-pointer ${
                      deleteModuleChoice === 'move_tasks'
                        ? 'bg-amber-500/10 border-amber-400 shadow-2xs'
                        : 'bg-canvas/50 border-surface-border'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <input
                        type="radio"
                        name="deleteAction"
                        checked={deleteModuleChoice === 'move_tasks'}
                        onChange={() => setDeleteModuleChoice('move_tasks')}
                        className="mt-0.5 cursor-pointer"
                      />
                      <div className="space-y-1 text-xs flex-1">
                        <span className="font-bold text-coffee block">
                          Mover as aulas para outro módulo
                        </span>
                        <p className="text-coffee-muted text-[11px]">
                          Transfere todas as aulas para o módulo abaixo antes de apagar.
                        </p>
                        {deleteModuleChoice === 'move_tasks' && (
                          <select
                            value={deleteModuleTargetMonth}
                            onChange={(e) => setDeleteModuleTargetMonth(Number(e.target.value))}
                            className="w-full mt-2 px-3 py-2 bg-white rounded-xl border border-surface-border text-xs font-bold text-coffee min-h-[44px]"
                          >
                            {otherMonths.map((om) => (
                              <option key={om.month} value={om.month}>
                                {om.title}
                              </option>
                            ))}
                          </select>
                        )}
                      </div>
                    </div>
                  </label>

                  {/* Opção 2: Excluir tudo */}
                  <label
                    onClick={() => setDeleteModuleChoice('delete_all')}
                    className={`block p-3 rounded-2xl border transition-all cursor-pointer ${
                      deleteModuleChoice === 'delete_all'
                        ? 'bg-red-50 border-red-300 shadow-2xs'
                        : 'bg-canvas/50 border-surface-border'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <input
                        type="radio"
                        name="deleteAction"
                        checked={deleteModuleChoice === 'delete_all'}
                        onChange={() => setDeleteModuleChoice('delete_all')}
                        className="mt-0.5 cursor-pointer"
                      />
                      <div className="space-y-0.5 text-xs">
                        <span className="font-bold text-red-900 block">Excluir tudo</span>
                        <p className="text-red-700/80 text-[11px]">
                          Apaga o módulo e todas as suas {tasksInModule.length} aulas e subtarefas.
                        </p>
                      </div>
                    </div>
                  </label>
                </div>
              ) : null}

              {/* Botões de Ação */}
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-surface-border">
                <button
                  type="button"
                  disabled={isDeletingModuleLoading}
                  onClick={() => setIsDeleteModuleConfirmOpen(false)}
                  className="btn-secondary-tactile px-4 py-2.5 rounded-xl text-xs font-bold min-h-[44px] cursor-pointer"
                >
                  Voltar
                </button>

                <button
                  type="button"
                  disabled={isDeletingModuleLoading}
                  onClick={handleExecuteDeleteMonth}
                  className={`btn-tactile px-4 py-2.5 rounded-xl text-xs font-bold min-h-[44px] cursor-pointer ${
                    deleteModuleChoice === 'move_tasks'
                      ? '!bg-terracotta text-white'
                      : '!bg-red-700 !text-white hover:!bg-red-800'
                  }`}
                >
                  {isDeletingModuleLoading
                    ? 'Excluindo...'
                    : deleteModuleChoice === 'move_tasks'
                    ? 'Mover Aulas e Excluir Módulo'
                    : 'Excluir Módulo e Aulas'}
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
