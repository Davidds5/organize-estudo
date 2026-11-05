'use client';

import React, { useState } from 'react';
import { StudyTask, CategoryType, TaskStatus, MonthModule, TaskSubtask } from '@/types';
import {
  CheckCircle2,
  Clock,
  Circle,
  Plus,
  Filter,
  Sparkles,
  Code2,
  Terminal,
  FileCode,
  Briefcase,
  Coffee,
  X,
  Edit3,
  Trash2,
  ArrowUp,
  ArrowDown,
  Search,
  ExternalLink,
  ListTodo,
  Layers,
  Check,
  BookOpen,
} from 'lucide-react';

interface TrilhaEstudosProps {
  tasks: StudyTask[];
  months: MonthModule[];
  onToggleStatus: (taskId: string, newStatus: TaskStatus) => void;
  onAddTask: (task: Omit<StudyTask, 'id'>) => void;
  onEditTask: (task: StudyTask) => void;
  onDeleteTask: (taskId: string) => void;
  onReorderTask: (taskId: string, direction: 'up' | 'down') => void;
  onToggleSubtask: (taskId: string, subtaskId: string) => void;
  onEditMonth: (month: MonthModule) => void;
}

const CATEGORY_LABELS: Record<CategoryType, { label: string; color: string; icon: any }> = {
  javascript: { label: 'JavaScript', color: 'bg-amber-100 text-amber-900 border-amber-200', icon: Code2 },
  typescript: { label: 'TypeScript', color: 'bg-blue-100 text-blue-900 border-blue-200', icon: FileCode },
  nextjs: { label: 'Next.js / React', color: 'bg-stone-200 text-stone-900 border-stone-300', icon: Layers },
  java: { label: 'Java / Spring', color: 'bg-orange-100 text-orange-900 border-orange-200', icon: Coffee },
  devops: { label: 'DevOps / Docker', color: 'bg-teal-100 text-teal-900 border-teal-200', icon: Terminal },
  carreira: { label: 'Carreira & Vagas', color: 'bg-rose-100 text-rose-900 border-rose-200', icon: Briefcase },
  buffer: { label: '🌿 Buffer / Descanso', color: 'bg-emerald-100 text-emerald-900 border-emerald-200', icon: Sparkles },
};

export function TrilhaEstudos({
  tasks,
  months,
  onToggleStatus,
  onAddTask,
  onEditTask,
  onDeleteTask,
  onReorderTask,
  onToggleSubtask,
  onEditMonth,
}: TrilhaEstudosProps) {
  const [selectedMonth, setSelectedMonth] = useState<number>(2); // Padrão Mês 2 atual
  const [selectedCategory, setSelectedCategory] = useState<CategoryType | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Modais
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<StudyTask | null>(null);
  const [editingMonthData, setEditingMonthData] = useState<MonthModule | null>(null);
  const [deletingTaskId, setDeletingTaskId] = useState<string | null>(null);

  // Form states para nova aula
  const [newTitle, setNewTitle] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newCategory, setNewCategory] = useState<CategoryType>('javascript');
  const [newWeek, setNewWeek] = useState<number>(6);
  const [newEstimatedHours, setNewEstimatedHours] = useState<number>(2);
  const [newLink, setNewLink] = useState('');

  // Subtarefa input temporário no modal de edição
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('');

  // Dados do mês selecionado
  const currentMonthData = months.find((m) => m.month === selectedMonth) || months[0];

  // Tarefas do mês ordenadas
  const monthTasks = tasks
    .filter((t) => t.month === selectedMonth)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  // Progresso do mês
  const monthCompletedCount = monthTasks.filter((t) => t.status === 'completed').length;
  const monthTotalCount = monthTasks.length;
  const monthPercent = monthTotalCount > 0 ? Math.round((monthCompletedCount / monthTotalCount) * 100) : 0;

  // Filtragem
  const filteredTasks = monthTasks.filter((task) => {
    const matchCategory = selectedCategory === 'all' || task.category === selectedCategory;
    const matchSearch =
      searchQuery.trim() === '' ||
      task.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      task.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchCategory && matchSearch;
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
      description: newDescription.trim() || 'Aula ou exercício prático.',
      month: selectedMonth,
      week: newWeek,
      category: newCategory,
      status: 'pending',
      estimatedHours: newEstimatedHours,
      spentHours: 0,
      link: newLink.trim() || undefined,
      subtasks: [],
      isCustom: true,
      order: monthTasks.length + 1,
    });

    setNewTitle('');
    setNewDescription('');
    setNewLink('');
    setIsAddModalOpen(false);
  };

  const handleSaveEditedTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTask) return;
    onEditTask(editingTask);
    setEditingTask(null);
  };

  const handleAddSubtaskToEditing = () => {
    if (!newSubtaskTitle.trim() || !editingTask) return;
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
  };

  const handleRemoveSubtaskFromEditing = (subId: string) => {
    if (!editingTask) return;
    setEditingTask({
      ...editingTask,
      subtasks: (editingTask.subtasks || []).filter((s) => s.id !== subId),
    });
  };

  return (
    <div className="space-y-6">
      {/* =========================================================================
          SELETOR DE MÊS (1 A 6)
          ========================================================================= */}
      <div className="bg-card rounded-2xl p-3 sm:p-4 border border-surface-border shadow-sm">
        <div className="flex items-center justify-between mb-2 px-1">
          <span className="text-xs font-bold text-coffee-muted uppercase tracking-wider">
            Navegar pelos 6 Meses:
          </span>
          <span className="text-xs font-mono font-bold text-terracotta">
            Mês {selectedMonth} ({monthPercent}% concluído)
          </span>
        </div>

        {/* Abas com rolagem suave */}
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
          {months.map((mod) => {
            const isSelected = mod.month === selectedMonth;
            const mTasks = tasks.filter((t) => t.month === mod.month);
            const comp = mTasks.filter((t) => t.status === 'completed').length;
            const tot = mTasks.length;
            const pct = tot > 0 ? Math.round((comp / tot) * 100) : 0;

            return (
              <button
                key={mod.month}
                onClick={() => setSelectedMonth(mod.month)}
                className={`px-3.5 py-2.5 rounded-xl text-left transition-all whitespace-nowrap flex-shrink-0 flex flex-col justify-between min-w-[130px] sm:min-w-[145px] ${
                  isSelected
                    ? 'btn-tactile ring-2 ring-terracotta/40'
                    : 'btn-secondary-tactile'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold font-mono">MÊS {mod.month}</span>
                  {pct === 100 && (
                    <span className="text-[10px] bg-emerald-500 text-white px-1 rounded font-bold">100%</span>
                  )}
                </div>
                <div className="text-[11px] font-medium opacity-90 truncate max-w-[120px] mt-1">
                  {mod.weeks}
                </div>
                <div className="text-[10px] font-mono opacity-80 mt-1">
                  {comp}/{tot} aulas ({pct}%)
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* =========================================================================
          CARD RESUMO DO MÊS (COM EDIÇÃO DE DADOS DO MÊS)
          ========================================================================= */}
      <div className="bg-card rounded-2xl p-5 border border-surface-border shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg sm:text-xl font-extrabold text-coffee">
                {currentMonthData.title}
              </h2>
              <button
                onClick={() => setEditingMonthData({ ...currentMonthData })}
                className="btn-secondary-tactile p-1 rounded-lg text-coffee-muted hover:text-coffee"
                title="Editar dados deste Mês"
              >
                <Edit3 className="w-3.5 h-3.5" />
              </button>
            </div>
            <p className="text-xs sm:text-sm text-coffee-muted mt-0.5">
              {currentMonthData.subtitle}
            </p>
          </div>

          <button
            onClick={() => setIsAddModalOpen(true)}
            className="btn-tactile px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 self-start sm:self-center"
          >
            <Plus className="w-3.5 h-3.5" />
            Adicionar Aula
          </button>
        </div>

        {/* Barra de Progresso do Mês */}
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs font-bold">
            <span className="text-coffee-muted">Progresso do Mês {selectedMonth}:</span>
            <span className="font-mono text-terracotta">{monthPercent}% ({monthCompletedCount}/{monthTotalCount} concluídas)</span>
          </div>
          <div className="w-full h-2.5 bg-canvas rounded-full overflow-hidden border border-surface-border">
            <div
              className="h-full bg-gradient-to-r from-terracotta to-[#A25265] rounded-full transition-all duration-500"
              style={{ width: `${Math.max(2, monthPercent)}%` }}
            />
          </div>
        </div>

        {/* Foco e Marco do Mês */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          <div className="bg-canvas p-3 rounded-xl border border-surface-border">
            <strong className="block text-terracotta font-bold mb-1">🎯 Foco Técnico:</strong>
            <p className="text-coffee-muted">{currentMonthData.focus}</p>
          </div>
          <div className="bg-canvas p-3 rounded-xl border border-surface-border">
            <strong className="block text-[#A25265] font-bold mb-1">🏆 Marco Obrigatório:</strong>
            <p className="text-coffee-muted">{currentMonthData.milestone}</p>
          </div>
        </div>

        {/* Campo de Busca & Filtros por Categoria */}
        <div className="space-y-2 pt-2 border-t border-surface-border/60">
          {/* Busca por texto */}
          <div className="relative">
            <Search className="w-4 h-4 text-coffee-faint absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Buscar aula por título, conteúdo ou palavra-chave..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3.5 py-2 bg-canvas rounded-xl border border-surface-border focus:border-terracotta focus:outline-none text-xs text-coffee font-medium"
            />
          </div>

          {/* Filtros por Categoria */}
          <div className="flex items-center gap-1.5 overflow-x-auto pt-1 scrollbar-none text-xs">
            <span className="text-coffee-faint font-semibold flex items-center gap-1 mr-1 flex-shrink-0">
              <Filter className="w-3.5 h-3.5" /> Filtrar:
            </span>

            <button
              onClick={() => setSelectedCategory('all')}
              className={`px-2.5 py-1 rounded-lg font-bold transition-all whitespace-nowrap ${
                selectedCategory === 'all'
                  ? 'btn-tactile text-white shadow-xs'
                  : 'bg-canvas text-coffee-muted hover:text-coffee border border-surface-border'
              }`}
            >
              Todas ({monthTasks.length})
            </button>

            {(Object.keys(CATEGORY_LABELS) as CategoryType[]).map((cat) => {
              const count = monthTasks.filter((t) => t.category === cat).length;
              if (count === 0) return null;

              return (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-2.5 py-1 rounded-lg font-bold transition-all whitespace-nowrap ${
                    selectedCategory === cat
                      ? 'bg-coffee text-white shadow-xs'
                      : 'bg-canvas text-coffee-muted hover:text-coffee border border-surface-border'
                  }`}
                >
                  {CATEGORY_LABELS[cat].label} ({count})
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* =========================================================================
          LISTA DE AULAS DO MÊS COM REORDENAÇÃO, SUBTAREFAS E AÇÕES COMPLETAS
          ========================================================================= */}
      <div className="space-y-3">
        {filteredTasks.length === 0 ? (
          <div className="bg-card rounded-2xl p-8 text-center border border-surface-border text-coffee-muted text-sm">
            Nenhuma aula encontrada para este filtro ou busca.
          </div>
        ) : (
          filteredTasks.map((task, index) => {
            const catInfo = CATEGORY_LABELS[task.category] || CATEGORY_LABELS.javascript;
            const CategoryIcon = catInfo.icon;

            const subtasks = task.subtasks || [];
            const completedSubCount = subtasks.filter((s) => s.completed).length;
            const totalSubCount = subtasks.length;
            const subtaskPercent =
              totalSubCount > 0 ? Math.round((completedSubCount / totalSubCount) * 100) : 0;

            return (
              <div
                key={task.id}
                className="interactive-item bg-card rounded-2xl p-4 sm:p-5 border border-surface-border shadow-xs space-y-3"
              >
                {/* Linha Principal */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3 flex-1 min-w-0">
                    {/* Botão de Alternância de Status Rápido */}
                    <button
                      onClick={() => onToggleStatus(task.id, handleNextStatus(task.status))}
                      className="mt-0.5 flex-shrink-0 transition-transform active:scale-90"
                      title="Clique para alternar: Pendente -> Em Andamento -> Concluído"
                    >
                      {task.status === 'completed' && (
                        <CheckCircle2 className="w-6 h-6 text-emerald-600 fill-emerald-100" />
                      )}
                      {task.status === 'in_progress' && (
                        <Clock className="w-6 h-6 text-amber-600 fill-amber-100 animate-pulse" />
                      )}
                      {task.status === 'pending' && (
                        <Circle className="w-6 h-6 text-coffee-faint hover:text-terracotta" />
                      )}
                    </button>

                    <div className="space-y-1 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold border flex items-center gap-1 ${catInfo.color}`}>
                          <CategoryIcon className="w-3 h-3" />
                          {catInfo.label}
                        </span>
                        <span className="text-[11px] font-mono text-coffee-faint font-semibold">
                          Semana {task.week}
                        </span>
                        {task.estimatedHours && (
                          <span className="text-[10px] font-mono bg-canvas text-coffee-muted px-1.5 py-0.5 rounded border border-surface-border">
                            {task.spentHours || 0}h / {task.estimatedHours}h est.
                          </span>
                        )}
                        {task.link && (
                          <a
                            href={task.link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[10px] text-terracotta font-bold flex items-center gap-0.5 hover:underline"
                          >
                            <ExternalLink className="w-3 h-3" /> Link
                          </a>
                        )}
                      </div>

                      <h3
                        className={`text-sm sm:text-base font-bold text-coffee leading-snug ${
                          task.status === 'completed' ? 'line-through opacity-70' : ''
                        }`}
                      >
                        {task.title}
                      </h3>

                      <p className="text-xs text-coffee-muted leading-relaxed">
                        {task.description}
                      </p>
                    </div>
                  </div>

                  {/* Lado Direito: Status + Reordenação + Edição/Exclusão */}
                  <div className="flex items-center sm:flex-col sm:items-end justify-between gap-2 flex-shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-surface-border">
                    <span
                      onClick={() => onToggleStatus(task.id, handleNextStatus(task.status))}
                      className={`px-2.5 py-1 rounded-full text-xs font-bold cursor-pointer transition-colors ${
                        task.status === 'completed'
                          ? 'bg-emerald-100 text-emerald-800'
                          : task.status === 'in_progress'
                          ? 'bg-amber-100 text-amber-900 border border-amber-300'
                          : 'bg-canvas text-coffee-muted border border-surface-border'
                      }`}
                    >
                      {task.status === 'completed'
                        ? '✓ Concluído'
                        : task.status === 'in_progress'
                        ? '⏳ Em Andamento'
                        : '○ Pendente'}
                    </span>

                    {/* Botões de Ação Táteis */}
                    <div className="flex items-center gap-1">
                      {/* Subir / Descer Ordem */}
                      <button
                        disabled={index === 0}
                        onClick={() => onReorderTask(task.id, 'up')}
                        className="btn-secondary-tactile p-1 rounded-md text-coffee-faint hover:text-coffee disabled:opacity-30"
                        title="Mover para cima"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        disabled={index === filteredTasks.length - 1}
                        onClick={() => onReorderTask(task.id, 'down')}
                        className="btn-secondary-tactile p-1 rounded-md text-coffee-faint hover:text-coffee disabled:opacity-30"
                        title="Mover para baixo"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>

                      {/* Editar Aula */}
                      <button
                        onClick={() => setEditingTask({ ...task })}
                        className="btn-secondary-tactile p-1 rounded-md text-coffee-muted hover:text-coffee"
                        title="Editar detalhes e subtarefas da aula"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>

                      {/* Excluir Aula */}
                      <button
                        onClick={() => setDeletingTaskId(task.id)}
                        className="btn-secondary-tactile p-1 rounded-md text-red-600 hover:text-red-800 border-red-200"
                        title="Excluir aula"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Subtarefas / Checklist Inline */}
                {totalSubCount > 0 && (
                  <div className="bg-canvas/80 p-3 rounded-xl border border-surface-border space-y-2 mt-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-coffee flex items-center gap-1">
                        <ListTodo className="w-3.5 h-3.5 text-terracotta" />
                        Checklist ({completedSubCount}/{totalSubCount})
                      </span>
                      <span className="font-mono text-coffee-muted text-[11px]">
                        {subtaskPercent}%
                      </span>
                    </div>

                    <div className="w-full h-1.5 bg-surface-muted rounded-full overflow-hidden">
                      <div
                        className="h-full bg-emerald-600 rounded-full transition-all duration-300"
                        style={{ width: `${subtaskPercent}%` }}
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
                      {subtasks.map((sub) => (
                        <div
                          key={sub.id}
                          onClick={() => onToggleSubtask(task.id, sub.id)}
                          className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-white/60 cursor-pointer text-xs"
                        >
                          <div
                            className={`w-4 h-4 rounded flex items-center justify-center border transition-colors ${
                              sub.completed
                                ? 'bg-emerald-600 border-emerald-600 text-white'
                                : 'border-coffee/30 bg-white'
                            }`}
                          >
                            {sub.completed && <Check className="w-3 h-3" />}
                          </div>
                          <span
                            className={`truncate ${
                              sub.completed ? 'line-through text-coffee-muted' : 'text-coffee font-medium'
                            }`}
                          >
                            {sub.title}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* =========================================================================
          MODAL ADICIONAR NOVA AULA
          ========================================================================= */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-card w-full max-w-lg rounded-2xl sm:rounded-3xl border border-surface-border shadow-2xl p-5 sm:p-6 space-y-4 my-auto">
            <div className="flex items-center justify-between border-b border-surface-border pb-3">
              <h3 className="text-base sm:text-lg font-bold text-coffee flex items-center gap-2">
                <Plus className="w-5 h-5 text-terracotta" />
                Adicionar Nova Aula no Mês {selectedMonth}
              </h3>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="text-coffee-faint hover:text-coffee p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateTask} className="space-y-4 text-xs sm:text-sm">
              <div>
                <label className="block font-bold text-coffee mb-1">Título da Aula:</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Aula 92: Prototypes na Prática"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-canvas rounded-xl border border-surface-border focus:border-terracotta focus:outline-none text-coffee font-medium"
                />
              </div>

              <div>
                <label className="block font-bold text-coffee mb-1">Descrição / O que praticar:</label>
                <textarea
                  rows={2}
                  placeholder="Ex: Implementar getters e setters na entidade de agendamento..."
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  className="w-full px-3 py-2 bg-canvas rounded-xl border border-surface-border focus:border-terracotta focus:outline-none text-coffee font-medium resize-none"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block font-bold text-coffee mb-1">Categoria:</label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as CategoryType)}
                    className="w-full px-2.5 py-2 bg-canvas rounded-xl border border-surface-border font-medium text-coffee"
                  >
                    <option value="javascript">JavaScript</option>
                    <option value="typescript">TypeScript</option>
                    <option value="nextjs">Next.js</option>
                    <option value="java">Java / Spring</option>
                    <option value="devops">DevOps / Docker</option>
                    <option value="carreira">Carreira / Vagas</option>
                    <option value="buffer">Buffer / Descanso</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-coffee mb-1">Semana (1-24):</label>
                  <input
                    type="number"
                    min={1}
                    max={24}
                    value={newWeek}
                    onChange={(e) => setNewWeek(Number(e.target.value))}
                    className="w-full px-2.5 py-2 bg-canvas rounded-xl border border-surface-border font-mono font-medium text-coffee"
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
                    className="w-full px-2.5 py-2 bg-canvas rounded-xl border border-surface-border font-mono font-medium text-coffee"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-coffee mb-1">Link (Vídeo / Documentação - Opcional):</label>
                <input
                  type="url"
                  placeholder="https://..."
                  value={newLink}
                  onChange={(e) => setNewLink(e.target.value)}
                  className="w-full px-3 py-2 bg-canvas rounded-xl border border-surface-border focus:border-terracotta focus:outline-none text-coffee font-medium"
                />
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
          MODAL DE EDIÇÃO COMPLETA DA AULA (COM SUBTAREFAS)
          ========================================================================= */}
      {editingTask && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-card w-full max-w-lg rounded-2xl sm:rounded-3xl border border-surface-border shadow-2xl p-5 sm:p-6 space-y-4 my-auto">
            <div className="flex items-center justify-between border-b border-surface-border pb-3">
              <h3 className="text-base sm:text-lg font-bold text-coffee flex items-center gap-2">
                <Edit3 className="w-5 h-5 text-terracotta" />
                Editar Aula & Subtarefas
              </h3>
              <button
                onClick={() => setEditingTask(null)}
                className="text-coffee-faint hover:text-coffee p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEditedTask} className="space-y-4 text-xs sm:text-sm">
              <div>
                <label className="block font-bold text-coffee mb-1">Título:</label>
                <input
                  type="text"
                  required
                  value={editingTask.title}
                  onChange={(e) => setEditingTask({ ...editingTask, title: e.target.value })}
                  className="w-full px-3 py-2 bg-canvas rounded-xl border border-surface-border font-medium text-coffee"
                />
              </div>

              <div>
                <label className="block font-bold text-coffee mb-1">Descrição:</label>
                <textarea
                  rows={2}
                  value={editingTask.description}
                  onChange={(e) => setEditingTask({ ...editingTask, description: e.target.value })}
                  className="w-full px-3 py-2 bg-canvas rounded-xl border border-surface-border font-medium text-coffee resize-none"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block font-bold text-coffee mb-1">Categoria:</label>
                  <select
                    value={editingTask.category}
                    onChange={(e) => setEditingTask({ ...editingTask, category: e.target.value as CategoryType })}
                    className="w-full px-2 py-2 bg-canvas rounded-xl border border-surface-border font-medium text-coffee"
                  >
                    <option value="javascript">JavaScript</option>
                    <option value="typescript">TypeScript</option>
                    <option value="nextjs">Next.js</option>
                    <option value="java">Java / Spring</option>
                    <option value="devops">DevOps / Docker</option>
                    <option value="carreira">Carreira / Vagas</option>
                    <option value="buffer">Buffer / Descanso</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-coffee mb-1">Status:</label>
                  <select
                    value={editingTask.status}
                    onChange={(e) => setEditingTask({ ...editingTask, status: e.target.value as TaskStatus })}
                    className="w-full px-2 py-2 bg-canvas rounded-xl border border-surface-border font-medium text-coffee"
                  >
                    <option value="pending">○ Pendente</option>
                    <option value="in_progress">⏳ Em Andamento</option>
                    <option value="completed">✓ Concluído</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-coffee mb-1">Horas Est.:</label>
                  <input
                    type="number"
                    step="0.5"
                    value={editingTask.estimatedHours || 2}
                    onChange={(e) => setEditingTask({ ...editingTask, estimatedHours: Number(e.target.value) })}
                    className="w-full px-2 py-2 bg-canvas rounded-xl border border-surface-border font-mono font-medium text-coffee"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-coffee mb-1">Link de Apoio (URL):</label>
                <input
                  type="url"
                  placeholder="https://..."
                  value={editingTask.link || ''}
                  onChange={(e) => setEditingTask({ ...editingTask, link: e.target.value })}
                  className="w-full px-3 py-2 bg-canvas rounded-xl border border-surface-border font-medium text-coffee"
                />
              </div>

              {/* Gerenciamento de Subtarefas */}
              <div className="bg-canvas p-3 rounded-xl border border-surface-border space-y-2">
                <span className="block font-bold text-coffee flex items-center gap-1.5">
                  <ListTodo className="w-4 h-4 text-terracotta" />
                  Subtarefas (Checklist da Aula):
                </span>

                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Adicionar subtarefa..."
                    value={newSubtaskTitle}
                    onChange={(e) => setNewSubtaskTitle(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddSubtaskToEditing();
                      }
                    }}
                    className="flex-1 px-2.5 py-1.5 bg-white rounded-lg border border-surface-border text-xs text-coffee"
                  />
                  <button
                    type="button"
                    onClick={handleAddSubtaskToEditing}
                    className="btn-secondary-tactile px-3 py-1.5 rounded-lg text-xs font-bold"
                  >
                    + Adicionar
                  </button>
                </div>

                {/* Lista de subtarefas da aula */}
                <div className="space-y-1.5 max-h-36 overflow-y-auto pt-1">
                  {(editingTask.subtasks || []).map((sub) => (
                    <div
                      key={sub.id}
                      className="flex items-center justify-between gap-2 p-1.5 bg-white rounded-lg border border-surface-border/60 text-xs"
                    >
                      <div className="flex items-center gap-2 truncate">
                        <input
                          type="checkbox"
                          checked={sub.completed}
                          onChange={() => {
                            setEditingTask({
                              ...editingTask,
                              subtasks: (editingTask.subtasks || []).map((s) =>
                                s.id === sub.id ? { ...s, completed: !s.completed } : s
                              ),
                            });
                          }}
                          className="accent-terracotta rounded"
                        />
                        <span className={sub.completed ? 'line-through text-coffee-muted' : 'text-coffee'}>
                          {sub.title}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveSubtaskFromEditing(sub.id)}
                        className="text-red-500 hover:text-red-700 p-0.5"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-surface-border">
                <button
                  type="button"
                  onClick={() => setEditingTask(null)}
                  className="btn-secondary-tactile px-4 py-2 rounded-xl text-xs font-bold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="btn-tactile px-6 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  Salvar Aula
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL DE EDIÇÃO DO MÊS
          ========================================================================= */}
      {editingMonthData && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-card w-full max-w-lg rounded-2xl sm:rounded-3xl border border-surface-border shadow-2xl p-5 sm:p-6 space-y-4 my-auto">
            <div className="flex items-center justify-between border-b border-surface-border pb-3">
              <h3 className="text-base sm:text-lg font-bold text-coffee flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-terracotta" />
                Editar Mês {editingMonthData.month}
              </h3>
              <button
                onClick={() => setEditingMonthData(null)}
                className="text-coffee-faint hover:text-coffee p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                onEditMonth(editingMonthData);
                setEditingMonthData(null);
              }}
              className="space-y-4 text-xs sm:text-sm"
            >
              <div>
                <label className="block font-bold text-coffee mb-1">Título do Mês:</label>
                <input
                  type="text"
                  required
                  value={editingMonthData.title}
                  onChange={(e) => setEditingMonthData({ ...editingMonthData, title: e.target.value })}
                  className="w-full px-3 py-2 bg-canvas rounded-xl border border-surface-border font-medium text-coffee"
                />
              </div>

              <div>
                <label className="block font-bold text-coffee mb-1">Subtítulo:</label>
                <input
                  type="text"
                  value={editingMonthData.subtitle}
                  onChange={(e) => setEditingMonthData({ ...editingMonthData, subtitle: e.target.value })}
                  className="w-full px-3 py-2 bg-canvas rounded-xl border border-surface-border font-medium text-coffee"
                />
              </div>

              <div>
                <label className="block font-bold text-coffee mb-1">🎯 Foco Técnico:</label>
                <textarea
                  rows={2}
                  value={editingMonthData.focus}
                  onChange={(e) => setEditingMonthData({ ...editingMonthData, focus: e.target.value })}
                  className="w-full px-3 py-2 bg-canvas rounded-xl border border-surface-border font-medium text-coffee resize-none"
                />
              </div>

              <div>
                <label className="block font-bold text-coffee mb-1">🏆 Marco Obrigatório:</label>
                <textarea
                  rows={2}
                  value={editingMonthData.milestone}
                  onChange={(e) => setEditingMonthData({ ...editingMonthData, milestone: e.target.value })}
                  className="w-full px-3 py-2 bg-canvas rounded-xl border border-surface-border font-medium text-coffee resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-surface-border">
                <button
                  type="button"
                  onClick={() => setEditingMonthData(null)}
                  className="btn-secondary-tactile px-4 py-2 rounded-xl text-xs font-bold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="btn-tactile px-6 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  Salvar Mês
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL DE CONFIRMAÇÃO DE EXCLUSÃO DE AULA
          ========================================================================= */}
      {deletingTaskId && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-card w-full max-w-sm rounded-2xl sm:rounded-3xl border border-surface-border shadow-2xl p-5 space-y-4 text-center">
            <div className="w-12 h-12 rounded-full bg-red-100 text-red-700 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-base font-bold text-coffee">Excluir esta Aula?</h4>
              <p className="text-xs text-coffee-muted mt-1">
                A aula será removida da trilha. Você poderá desfazer a exclusão no toast de 5 segundos.
              </p>
            </div>
            <div className="flex items-center justify-center gap-2 pt-2">
              <button
                onClick={() => setDeletingTaskId(null)}
                className="btn-secondary-tactile px-4 py-2 rounded-xl text-xs font-bold"
              >
                Cancelar
              </button>
              <button
                onClick={() => {
                  onDeleteTask(deletingTaskId);
                  setDeletingTaskId(null);
                }}
                className="btn-tactile px-5 py-2 rounded-xl text-xs font-bold bg-red-600 hover:bg-red-700"
              >
                Confirmar Exclusão
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
