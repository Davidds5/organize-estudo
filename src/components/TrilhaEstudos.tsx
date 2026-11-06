'use client';

import React, { useState } from 'react';
import { StudyTask, CategoryType, TaskStatus, MonthModule, TaskSubtask } from '@/types';
import {
  CheckCircle2,
  Clock,
  Circle,
  Plus,
  ChevronDown,
  ChevronUp,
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
} from 'lucide-react';

interface TrilhaEstudosProps {
  tasks: StudyTask[];
  months: MonthModule[];
  onToggleStatus: (taskId: string, newStatus: TaskStatus) => void;
  onBatchCompleteMonth?: (monthNumber: number, markCompleted: boolean) => void;
  onAddTask: (task: Omit<StudyTask, 'id'>) => void;
  onEditTask: (task: StudyTask) => void;
  onDeleteTask: (taskId: string) => void;
  onReorderTask: (taskId: string, direction: 'up' | 'down') => void;
  onToggleSubtask: (taskId: string, subtaskId: string) => void;
  onEditMonth: (month: MonthModule) => void;
  onAddMonth?: (month: MonthModule) => void;
  onDeleteMonth?: (monthNumber: number) => void;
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
}: TrilhaEstudosProps) {
  const [selectedMonth, setSelectedMonth] = useState<number>(months[0]?.month || 1);
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedTaskId, setExpandedTaskId] = useState<string | null>(null);

  // Modais
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<StudyTask | null>(null);
  const [editingMonthData, setEditingMonthData] = useState<MonthModule | null>(null);
  const [isNewMonthModalOpen, setIsNewMonthModalOpen] = useState(false);

  // Form states nova aula
  const [newTitle, setNewTitle] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newCategory, setNewCategory] = useState<CategoryType>('javascript');
  const [newWeek, setNewWeek] = useState<number>(1);
  const [newEstimatedHours, setNewEstimatedHours] = useState<number>(2);

  // Form states novo mês
  const [newMonthTitle, setNewMonthTitle] = useState('');
  const [newMonthFocus, setNewMonthFocus] = useState('');
  const [newMonthMilestone, setNewMonthMilestone] = useState('');

  // Subtarefa temporária no modal de edição
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('');

  // Mês atual selecionado
  const currentMonthData = months.find((m) => m.month === selectedMonth) || months[0] || {
    month: selectedMonth,
    title: `Mês ${selectedMonth}`,
    subtitle: 'Módulo de estudos',
    weeks: 'Semanas',
    focus: 'Conteúdo focado',
    milestone: 'Prática e entrega',
  };

  // Tarefas do mês atual
  const monthTasks = tasks
    .filter((t) => t.month === selectedMonth)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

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
      month: selectedMonth,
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
      subtitle: `Módulo ${nextMonthNum}`,
      weeks: `Semanas ${nextMonthNum * 4 - 3} a ${nextMonthNum * 4}`,
      focus: newMonthFocus.trim() || 'Estudos personalizados.',
      milestone: newMonthMilestone.trim() || 'Concluir tarefas do módulo.',
    });

    setSelectedMonth(nextMonthNum);
    setNewMonthTitle('');
    setNewMonthFocus('');
    setNewMonthMilestone('');
    setIsNewMonthModalOpen(false);
  };

  return (
    <div className="space-y-4">
      {/* =========================================================================
          CABEÇALHO LIMPO: SELETOR DE MÓDULOS / MESES
          ========================================================================= */}
      <div className="bg-card rounded-2xl p-3 sm:p-4 border border-surface-border shadow-xs">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[11px] font-bold text-coffee-muted uppercase tracking-wider">
            Cronograma de Módulos:
          </span>

          <button
            onClick={() => setIsNewMonthModalOpen(true)}
            className="btn-secondary-tactile px-2.5 py-1 rounded-lg text-xs font-bold text-terracotta flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" />
            Novo Módulo / Mês
          </button>
        </div>

        {/* Chips de Módulos Limpos e Elegantes */}
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
          {months.map((mod) => {
            const isSelected = mod.month === selectedMonth;
            const mTasks = tasks.filter((t) => t.month === mod.month);
            const comp = mTasks.filter((t) => t.status === 'completed').length;
            const tot = mTasks.length;

            return (
              <button
                key={mod.month}
                onClick={() => setSelectedMonth(mod.month)}
                className={`px-3 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap flex items-center gap-2 flex-shrink-0 ${
                  isSelected
                    ? 'btn-tactile shadow-xs'
                    : 'btn-secondary-tactile'
                }`}
              >
                <span>{mod.title.split(':')[0] || `Mês ${mod.month}`}</span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                  isSelected ? 'bg-white/20 text-white' : 'bg-canvas text-coffee-muted'
                }`}>
                  {comp}/{tot}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* =========================================================================
          RESUMO ENXUTO DO MÊS ATUAL
          ========================================================================= */}
      <div className="bg-card rounded-2xl p-4 sm:p-5 border border-surface-border shadow-xs space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-base sm:text-lg font-extrabold text-coffee truncate">
                {currentMonthData.title}
              </h2>
              <button
                onClick={() => setEditingMonthData({ ...currentMonthData })}
                className="btn-secondary-tactile p-1 rounded-md text-coffee-muted hover:text-coffee"
                title="Editar nome ou foco deste mês"
              >
                <Edit3 className="w-3.5 h-3.5" />
              </button>
            </div>
            <p className="text-xs text-coffee-muted truncate mt-0.5">
              {currentMonthData.focus}
            </p>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0 flex-wrap justify-end">
            {onBatchCompleteMonth && totalCount > 0 && (
              <button
                type="button"
                onClick={() => onBatchCompleteMonth(selectedMonth, completedCount < totalCount)}
                className="btn-secondary-tactile px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                title={
                  completedCount === totalCount
                    ? 'Reverter aulas deste módulo para pendente'
                    : 'Marcar todas as aulas deste mês como já estudadas antes do app'
                }
              >
                {completedCount === totalCount ? (
                  <>
                    <RotateCcw className="w-3.5 h-3.5 text-coffee-muted" />
                    <span className="hidden sm:inline">Desmarcar Mês</span>
                    <span className="sm:hidden">Desmarcar</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span className="hidden sm:inline">Marcar Mês como Estudado</span>
                    <span className="sm:hidden">Já Estudado</span>
                  </>
                )}
              </button>
            )}

            <button
              onClick={() => setIsAddModalOpen(true)}
              className="btn-tactile px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 flex-shrink-0 cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Nova Aula</span>
            </button>
          </div>
        </div>

        {/* Barra de Progresso Enxuta */}
        <div className="space-y-1">
          <div className="flex justify-between text-[11px] font-bold">
            <span className="text-coffee-muted">Progresso do Módulo:</span>
            <span className="font-mono text-terracotta">{monthPercent}% ({completedCount}/{totalCount} concluídas)</span>
          </div>
          <div className="w-full h-2 bg-canvas rounded-full overflow-hidden border border-surface-border">
            <div
              className="h-full bg-gradient-to-r from-terracotta to-[#8E3608] rounded-full transition-all duration-500"
              style={{ width: `${Math.max(2, monthPercent)}%` }}
            />
          </div>
        </div>

        {/* Campo de Busca Rápida */}
        <div className="relative pt-1">
          <Search className="w-4 h-4 text-coffee-faint absolute left-3 top-3.5" />
          <input
            type="text"
            placeholder="Buscar aula ou tópico..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-canvas rounded-xl border border-surface-border focus:border-terracotta focus:outline-none text-xs text-coffee font-medium"
          />
        </div>
      </div>

      {/* =========================================================================
          LISTA DE AULAS LIMPA E COMPACTA (ACCORDION EXPANSÍVEL)
          ========================================================================= */}
      <div className="space-y-2">
        {filteredTasks.length === 0 ? (
          <div className="bg-card rounded-2xl p-6 text-center border border-surface-border text-coffee-muted text-xs">
            Nenhuma aula neste módulo. Clique em <strong>"+ Nova Aula"</strong> para começar seu próprio plano!
          </div>
        ) : (
          filteredTasks.map((task) => {
            const isExpanded = expandedTaskId === task.id;
            const catInfo = CATEGORY_LABELS[task.category] || CATEGORY_LABELS.geral;
            const subtasks = task.subtasks || [];
            const completedSubCount = subtasks.filter((s) => s.completed).length;

            return (
              <div
                key={task.id}
                className="bg-card rounded-2xl border border-surface-border shadow-2xs overflow-hidden transition-all"
              >
                {/* Linha Principal Compacta */}
                <div className="p-3 sm:p-4 flex items-center justify-between gap-3">
                  {/* Status & Título */}
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <button
                      onClick={() => onToggleStatus(task.id, handleNextStatus(task.status))}
                      className="flex-shrink-0 transition-transform active:scale-90"
                      title="Mudar status"
                    >
                      {task.status === 'completed' && (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 fill-emerald-100" />
                      )}
                      {task.status === 'in_progress' && (
                        <Clock className="w-5 h-5 text-amber-600 fill-amber-100 animate-pulse" />
                      )}
                      {task.status === 'pending' && (
                        <Circle className="w-5 h-5 text-coffee-faint hover:text-terracotta" />
                      )}
                    </button>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`text-xs font-bold px-2 py-0.5 rounded-lg border shadow-2xs ${catInfo.color}`}>
                          {catInfo.label}
                        </span>
                        {task.estimatedHours && (
                          <span className="text-xs font-mono font-semibold text-coffee-muted">
                            {task.spentHours || 0}h / {task.estimatedHours}h
                          </span>
                        )}
                        {subtasks.length > 0 && (
                          <span className="text-xs font-mono font-bold bg-canvas text-coffee px-2 py-0.5 rounded-lg border border-surface-border">
                            {completedSubCount}/{subtasks.length}
                          </span>
                        )}
                      </div>

                      <h3
                        onClick={() => setExpandedTaskId(isExpanded ? null : task.id)}
                        className={`text-xs sm:text-sm font-bold text-coffee truncate cursor-pointer mt-0.5 ${
                          task.status === 'completed' ? 'line-through opacity-70' : ''
                        }`}
                      >
                        {task.title}
                      </h3>
                    </div>
                  </div>

                  {/* Ações Rápidas */}
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    <span
                      onClick={() => onToggleStatus(task.id, handleNextStatus(task.status))}
                      className={`hidden xs:inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-extrabold cursor-pointer transition-all ${
                        task.status === 'completed'
                          ? 'bg-emerald-700 text-white shadow-xs'
                          : task.status === 'in_progress'
                          ? 'bg-amber-600 text-white shadow-xs border border-amber-700'
                          : 'bg-stone-200 text-stone-900 border border-stone-300 font-bold'
                      }`}
                      title="Alternar status da aula"
                    >
                      {task.status === 'completed' ? '✓ Feito' : task.status === 'in_progress' ? '⏳ Ativo' : '○ Pend'}
                    </span>

                    <button
                      onClick={() => setEditingTask({ ...task })}
                      className="btn-secondary-tactile p-1.5 rounded-lg text-coffee-muted hover:text-coffee"
                      title="Editar"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>

                    <button
                      onClick={() => onDeleteTask(task.id)}
                      className="btn-secondary-tactile p-1.5 rounded-lg text-red-600 hover:text-red-800 border-red-200"
                      title="Excluir"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>

                    <button
                      onClick={() => setExpandedTaskId(isExpanded ? null : task.id)}
                      className="btn-secondary-tactile p-1.5 rounded-lg text-coffee-muted"
                      title="Ver detalhes"
                    >
                      {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>

                {/* Detalhes Expansíveis (Accordion) */}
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
                        if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") return null;
                        return (
                          <div>
                            <a
                              href={task.link}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-terracotta font-bold flex items-center gap-1 hover:underline inline-flex"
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
                              className="flex items-center gap-2 p-1 rounded hover:bg-canvas cursor-pointer"
                            >
                              <div
                                className={`w-3.5 h-3.5 rounded flex items-center justify-center border ${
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
          })
        )}
      </div>

      {/* =========================================================================
          MODAL ADICIONAR NOVO MÓDULO / MÊS
          ========================================================================= */}
      {isNewMonthModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-card w-full max-w-sm rounded-3xl border border-surface-border shadow-2xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-surface-border pb-3">
              <h4 className="text-base font-bold text-coffee flex items-center gap-2">
                <Plus className="w-4 h-4 text-terracotta" />
                Criar Novo Módulo / Fase
              </h4>
              <button
                onClick={() => setIsNewMonthModalOpen(false)}
                className="text-coffee-faint hover:text-coffee"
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
                  placeholder="Ex: Módulo 7: IA Generativa & LLMs"
                  value={newMonthTitle}
                  onChange={(e) => setNewMonthTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-canvas rounded-xl border border-surface-border text-coffee font-medium"
                />
              </div>

              <div>
                <label className="block font-bold text-coffee mb-1">Foco Técnico:</label>
                <input
                  type="text"
                  placeholder="Ex: Gemini API, LangChain e Prompting"
                  value={newMonthFocus}
                  onChange={(e) => setNewMonthFocus(e.target.value)}
                  className="w-full px-3 py-2 bg-canvas rounded-xl border border-surface-border text-coffee font-medium"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-surface-border">
                <button
                  type="button"
                  onClick={() => setIsNewMonthModalOpen(false)}
                  className="btn-secondary-tactile px-3 py-1.5 rounded-xl text-xs font-bold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="btn-tactile px-4 py-1.5 rounded-xl text-xs font-bold"
                >
                  Criar Módulo
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL ADICIONAR AULA
          ========================================================================= */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-card w-full max-w-lg rounded-2xl sm:rounded-3xl border border-surface-border shadow-2xl p-5 sm:p-6 space-y-4 my-auto">
            <div className="flex items-center justify-between border-b border-surface-border pb-3">
              <h3 className="text-base sm:text-lg font-bold text-coffee flex items-center gap-2">
                <Plus className="w-5 h-5 text-terracotta" />
                Nova Aula no {currentMonthData.title.split(':')[0] || `Mês ${selectedMonth}`}
              </h3>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="text-coffee-faint hover:text-coffee p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateTask} className="space-y-3 text-xs sm:text-sm">
              <div>
                <label className="block font-bold text-coffee mb-1">Título da Aula:</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Introdução ao Docker Compose"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-canvas rounded-xl border border-surface-border text-coffee font-medium"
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
                    className="w-full px-2 py-2 bg-canvas rounded-xl border border-surface-border font-medium text-coffee text-xs"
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
                    className="w-full px-2 py-2 bg-canvas rounded-xl border border-surface-border font-mono font-medium text-coffee"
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
                    className="w-full px-2 py-2 bg-canvas rounded-xl border border-surface-border font-mono font-medium text-coffee"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-surface-border">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="btn-secondary-tactile px-4 py-2 rounded-xl text-xs font-bold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="btn-tactile px-5 py-2 rounded-xl text-xs font-bold"
                >
                  Salvar Aula
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL EDITAR AULA & SUBTAREFAS
          ========================================================================= */}
      {editingTask && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-card w-full max-w-lg rounded-2xl sm:rounded-3xl border border-surface-border shadow-2xl p-5 sm:p-6 space-y-4 my-auto">
            <div className="flex items-center justify-between border-b border-surface-border pb-3">
              <h3 className="text-base sm:text-lg font-bold text-coffee flex items-center gap-2">
                <Edit3 className="w-5 h-5 text-terracotta" />
                Editar Aula
              </h3>
              <button
                onClick={() => setEditingTask(null)}
                className="text-coffee-faint hover:text-coffee"
              >
                ✕
              </button>
            </div>

            <form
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
                  className="w-full px-3 py-2 bg-canvas rounded-xl border border-surface-border text-coffee font-medium"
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
                    className="flex-1 px-2.5 py-1 bg-white rounded-lg border border-surface-border text-xs text-coffee"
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
                    className="btn-secondary-tactile px-3 py-1 rounded-lg text-xs font-bold"
                  >
                    + Adicionar
                  </button>
                </div>

                <div className="space-y-1 max-h-32 overflow-y-auto pt-1">
                  {(editingTask.subtasks || []).map((sub) => (
                    <div
                      key={sub.id}
                      className="flex items-center justify-between p-1 bg-white rounded border border-surface-border/60 text-xs"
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
                        className="text-red-500 hover:text-red-700 px-1"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-surface-border">
                <button
                  type="button"
                  onClick={() => setEditingTask(null)}
                  className="btn-secondary-tactile px-4 py-2 rounded-xl text-xs font-bold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="btn-tactile px-5 py-2 rounded-xl text-xs font-bold"
                >
                  Salvar Aula
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL EDITAR MÊS
          ========================================================================= */}
      {editingMonthData && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-card w-full max-w-sm rounded-3xl border border-surface-border shadow-2xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-surface-border pb-3">
              <h4 className="text-base font-bold text-coffee flex items-center gap-2">
                <Edit3 className="w-4 h-4 text-terracotta" />
                Editar Módulo
              </h4>
              <button
                onClick={() => setEditingMonthData(null)}
                className="text-coffee-faint hover:text-coffee"
              >
                ✕
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                onEditMonth(editingMonthData);
                setEditingMonthData(null);
              }}
              className="space-y-3 text-xs sm:text-sm"
            >
              <div>
                <label className="block font-bold text-coffee mb-1">Título:</label>
                <input
                  type="text"
                  required
                  value={editingMonthData.title}
                  onChange={(e) => setEditingMonthData({ ...editingMonthData, title: e.target.value })}
                  className="w-full px-3 py-2 bg-canvas rounded-xl border border-surface-border text-coffee font-medium"
                />
              </div>

              <div>
                <label className="block font-bold text-coffee mb-1">Foco Técnico:</label>
                <input
                  type="text"
                  value={editingMonthData.focus}
                  onChange={(e) => setEditingMonthData({ ...editingMonthData, focus: e.target.value })}
                  className="w-full px-3 py-2 bg-canvas rounded-xl border border-surface-border text-coffee font-medium"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-surface-border">
                <button
                  type="button"
                  onClick={() => setEditingMonthData(null)}
                  className="btn-secondary-tactile px-3 py-1.5 rounded-xl text-xs font-bold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="btn-tactile px-4 py-1.5 rounded-xl text-xs font-bold"
                >
                  Salvar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
