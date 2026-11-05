'use client';

import React, { useState } from 'react';
import { StudyTask, CategoryType, TaskStatus } from '@/types';
import { MONTH_MODULES } from '@/lib/storage';
import {
  CheckCircle2,
  Clock,
  Circle,
  Plus,
  Filter,
  Sparkles,
  Layers,
  ChevronRight,
  Code2,
  Terminal,
  FileCode,
  Briefcase,
  Coffee,
  X,
} from 'lucide-react';

interface TrilhaEstudosProps {
  tasks: StudyTask[];
  onToggleStatus: (taskId: string, newStatus: TaskStatus) => void;
  onAddTask: (task: Omit<StudyTask, 'id'>) => void;
  onDeleteTask?: (taskId: string) => void;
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
  onToggleStatus,
  onAddTask,
}: TrilhaEstudosProps) {
  const [selectedMonth, setSelectedMonth] = useState<number>(2); // Padrão Mês 2 atual
  const [selectedCategory, setSelectedCategory] = useState<CategoryType | 'all'>('all');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  // Form states para nova aula
  const [newTitle, setNewTitle] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newCategory, setNewCategory] = useState<CategoryType>('javascript');
  const [newWeek, setNewWeek] = useState<number>(6);

  // Filtros
  const currentMonthData = MONTH_MODULES.find((m) => m.month === selectedMonth) || MONTH_MODULES[0];

  const filteredTasks = tasks.filter((task) => {
    const matchMonth = task.month === selectedMonth;
    const matchCategory = selectedCategory === 'all' || task.category === selectedCategory;
    return matchMonth && matchCategory;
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
      description: newDescription.trim() || 'Aula ou exercício prático adicionado pelo usuário.',
      month: selectedMonth,
      week: newWeek,
      category: newCategory,
      status: 'pending',
      isCustom: true,
    });

    setNewTitle('');
    setNewDescription('');
    setIsAddModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* =========================================================================
          SELETOR DE MÊS (1 A 6) COM DESIGN CLOVIN TÁTIL
          ========================================================================= */}
      <div className="bg-card rounded-2xl p-3 sm:p-4 border border-surface-border shadow-sm">
        <div className="flex items-center justify-between mb-2 px-1">
          <span className="text-xs font-bold text-coffee-muted uppercase tracking-wider">
            Navegar pelos 6 Meses da Jornada:
          </span>
          <span className="text-xs font-mono font-bold text-terracotta">
            Mês {selectedMonth} Selecionado
          </span>
        </div>

        {/* Abas dos 6 Meses com rolagem horizontal no mobile */}
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
          {MONTH_MODULES.map((mod) => {
            const isSelected = mod.month === selectedMonth;
            const monthTasks = tasks.filter((t) => t.month === mod.month);
            const completedCount = monthTasks.filter((t) => t.status === 'completed').length;
            const totalCount = monthTasks.length;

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
                  {mod.month === 2 && (
                    <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" title="Mês Atual" />
                  )}
                </div>
                <div className="text-[11px] font-medium opacity-90 truncate max-w-[120px] mt-1">
                  {mod.weeks}
                </div>
                <div className="text-[10px] font-mono opacity-80 mt-1">
                  {completedCount}/{totalCount} concluídos
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* =========================================================================
          CARD RESUMO DO MÊS ATUAL
          ========================================================================= */}
      <div className="bg-card rounded-2xl p-5 border border-surface-border shadow-sm space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-coffee">
              {currentMonthData.title}
            </h2>
            <p className="text-xs sm:text-sm text-coffee-muted">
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

        {/* Marco e Foco */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 text-xs">
          <div className="bg-canvas p-3 rounded-xl border border-surface-border">
            <strong className="block text-terracotta font-bold mb-1">🎯 Foco Técnico:</strong>
            <p className="text-coffee-muted">{currentMonthData.focus}</p>
          </div>
          <div className="bg-canvas p-3 rounded-xl border border-surface-border">
            <strong className="block text-[#A25265] font-bold mb-1">🏆 Marco Obrigatório:</strong>
            <p className="text-coffee-muted">{currentMonthData.milestone}</p>
          </div>
        </div>

        {/* Filtros por Categoria */}
        <div className="flex items-center gap-1.5 overflow-x-auto pt-2 pb-1 scrollbar-none text-xs">
          <span className="text-coffee-faint font-semibold flex items-center gap-1 mr-1">
            <Filter className="w-3.5 h-3.5" /> Filtro:
          </span>

          <button
            onClick={() => setSelectedCategory('all')}
            className={`px-2.5 py-1 rounded-lg font-bold transition-all whitespace-nowrap ${
              selectedCategory === 'all'
                ? 'bg-terracotta text-white shadow-xs'
                : 'bg-canvas text-coffee-muted hover:text-coffee border border-surface-border'
            }`}
          >
            Todos ({tasks.filter((t) => t.month === selectedMonth).length})
          </button>

          {(Object.keys(CATEGORY_LABELS) as CategoryType[]).map((cat) => {
            const count = tasks.filter((t) => t.month === selectedMonth && t.category === cat).length;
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

      {/* =========================================================================
          LISTA DE AULAS / TAREFAS DO MÊS
          ========================================================================= */}
      <div className="space-y-3">
        {filteredTasks.length === 0 ? (
          <div className="bg-card rounded-2xl p-8 text-center border border-surface-border text-coffee-muted">
            <p className="text-sm font-medium">Nenhuma aula encontrada para este filtro.</p>
            <button
              onClick={() => setIsAddModalOpen(true)}
              className="btn-tactile px-4 py-2 rounded-xl text-xs font-bold mt-3 inline-flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              Adicionar primeira aula
            </button>
          </div>
        ) : (
          filteredTasks.map((task) => {
            const catInfo = CATEGORY_LABELS[task.category] || CATEGORY_LABELS.javascript;
            const CategoryIcon = catInfo.icon;

            return (
              <div
                key={task.id}
                className="interactive-item bg-card rounded-2xl p-4 sm:p-5 border border-surface-border shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                {/* Lado Esquerdo: Checkbox & Conteúdo */}
                <div className="flex items-start gap-3.5 flex-1 min-w-0">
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

                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold border flex items-center gap-1 ${catInfo.color}`}>
                        <CategoryIcon className="w-3 h-3" />
                        {catInfo.label}
                      </span>
                      <span className="text-[11px] font-mono text-coffee-faint font-semibold">
                        Semana {task.week}
                      </span>
                      {task.isCustom && (
                        <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-purple-100 text-purple-800 border border-purple-200">
                          Personalizada
                        </span>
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

                {/* Lado Direito: Badge do Status & Botão de Avanço */}
                <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 flex-shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-surface-border">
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

                  <button
                    onClick={() => onToggleStatus(task.id, handleNextStatus(task.status))}
                    className="btn-secondary-tactile px-2.5 py-1 rounded-lg text-[11px] font-bold text-coffee-muted hover:text-coffee flex items-center gap-1"
                  >
                    Mudar Status
                    <ChevronRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* =========================================================================
          MODAL ADICIONAR AULA PERSONALIZADA
          ========================================================================= */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-card w-full max-w-lg rounded-2xl sm:rounded-3xl border border-surface-border shadow-2xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-surface-border pb-3">
              <h3 className="text-base sm:text-lg font-bold text-coffee flex items-center gap-2">
                <Plus className="w-5 h-5 text-terracotta" />
                Adicionar Aula / Tópico na Trilha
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
                  placeholder="Ex: Aula 92: Factory Functions vs Classes"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-canvas rounded-xl border border-surface-border focus:border-terracotta focus:outline-none text-coffee font-medium"
                />
              </div>

              <div>
                <label className="block font-bold text-coffee mb-1">Descrição / O que praticar:</label>
                <textarea
                  rows={2}
                  placeholder="Ex: Implementação hands-on de getters e setters no BarberPro..."
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-canvas rounded-xl border border-surface-border focus:border-terracotta focus:outline-none text-coffee font-medium resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-coffee mb-1">Categoria:</label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as CategoryType)}
                    className="w-full px-3 py-2 bg-canvas rounded-xl border border-surface-border focus:border-terracotta focus:outline-none text-coffee font-medium"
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
                  <label className="block font-bold text-coffee mb-1">Semana (1 a 24):</label>
                  <input
                    type="number"
                    min={1}
                    max={24}
                    value={newWeek}
                    onChange={(e) => setNewWeek(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-canvas rounded-xl border border-surface-border focus:border-terracotta focus:outline-none text-coffee font-mono font-medium"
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
    </div>
  );
}

