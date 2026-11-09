'use client';

import React, { useState, useEffect } from 'react';
import { StudyTask, PlanItemPriority, PlanItem } from '@/types';
import { triggerHaptic } from '@/utils/haptics';
import { formatDateBr } from '@/lib/storage';
import { X, Calendar, Clock, Flag, BookOpen, Check } from 'lucide-react';

interface ModalAdicionarItemPlanoProps {
  isOpen: boolean;
  onClose: () => void;
  selectedDate: string; // YYYY-MM-DD
  tasks: StudyTask[];
  onSave: (item: {
    title: string;
    date: string;
    taskId?: string | null;
    priority: PlanItemPriority;
    plannedMinutes: number;
  }) => void;
}

export function ModalAdicionarItemPlano({
  isOpen,
  onClose,
  selectedDate,
  tasks,
  onSave,
}: ModalAdicionarItemPlanoProps) {
  const [mode, setMode] = useState<'task' | 'custom'>('task');
  const [selectedTaskId, setSelectedTaskId] = useState<string>('');
  const [customTitle, setCustomTitle] = useState<string>('');
  const [date, setDate] = useState<string>(selectedDate);
  const [priority, setPriority] = useState<PlanItemPriority>('media');
  const [plannedMinutes, setPlannedMinutes] = useState<number>(30);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setDate(selectedDate);
    setError(null);
  }, [selectedDate, isOpen]);

  // Se houver tarefas salvas, seleciona a primeira por padrão
  useEffect(() => {
    if (tasks.length > 0 && !selectedTaskId) {
      const inProgress = tasks.find((t) => t.status === 'in_progress');
      setSelectedTaskId(inProgress ? inProgress.id : tasks[0].id);
    }
  }, [tasks, selectedTaskId]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    triggerHaptic(15);

    let finalTitle = '';
    let finalTaskId: string | null = null;

    if (mode === 'task') {
      const task = tasks.find((t) => t.id === selectedTaskId);
      if (!task) {
        setError('Por favor, selecione uma aula do seu cronograma.');
        return;
      }
      finalTitle = task.title;
      finalTaskId = task.id;
    } else {
      if (!customTitle.trim()) {
        setError('Informe o título do estudo ou atividade.');
        return;
      }
      finalTitle = customTitle.trim();
    }

    if (!date) {
      setError('Informe a data do planejamento.');
      return;
    }

    onSave({
      title: finalTitle,
      date,
      taskId: finalTaskId,
      priority,
      plannedMinutes,
    });

    onClose();
  };

  const durationOptions = [15, 30, 45, 60, 90, 120];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-plano-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-[#FAF7F2] border border-[#E6E0D6] rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
        {/* Cabeçalho */}
        <div className="flex items-center justify-between p-5 sm:p-6 border-b border-[#E6E0D6] bg-white/70">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#C85A17]/10 flex items-center justify-center text-[#C85A17]">
              <Calendar className="w-4 h-4" />
            </div>
            <div>
              <h2 id="modal-plano-title" className="text-base sm:text-lg font-bold text-[#1F140E]">
                Planejar Estudo
              </h2>
              <p className="text-xs text-[#8D7B70]">
                {formatDateBr(date)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-[#8D7B70] hover:text-[#1F140E] hover:bg-[#EFE9DF] transition-colors cursor-pointer"
            aria-label="Fechar modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Formulário */}
        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-5">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 font-medium">
              {error}
            </div>
          )}

          {/* Alternador de Modo: Aula da Trilha vs Livre */}
          <div>
            <label className="block text-xs font-semibold text-[#8D7B70] mb-1.5">
              Tipo de Atividade
            </label>
            <div className="grid grid-cols-2 gap-2 p-1 bg-[#EFE9DF] rounded-xl text-xs font-bold">
              <button
                type="button"
                onClick={() => {
                  setMode('task');
                  setError(null);
                }}
                className={`py-2 px-3 rounded-lg flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  mode === 'task'
                    ? 'bg-white text-[#1F140E] shadow-xs'
                    : 'text-[#8D7B70] hover:text-[#1F140E]'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Aula do Cronograma</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('custom');
                  setError(null);
                }}
                className={`py-2 px-3 rounded-lg flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  mode === 'custom'
                    ? 'bg-white text-[#1F140E] shadow-xs'
                    : 'text-[#8D7B70] hover:text-[#1F140E]'
                }`}
              >
                <span>Atividade Livre</span>
              </button>
            </div>
          </div>

          {/* Seleção de Aula ou Título Livre */}
          {mode === 'task' ? (
            <div>
              <label htmlFor="task-select" className="block text-xs font-semibold text-[#8D7B70] mb-1.5">
                Selecione a Aula Salva
              </label>
              {tasks.length > 0 ? (
                <select
                  id="task-select"
                  value={selectedTaskId}
                  onChange={(e) => setSelectedTaskId(e.target.value)}
                  className="w-full bg-white border border-[#E6E0D6] rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-[#1F140E] focus:outline-none focus:border-[#C85A17] focus:ring-1 focus:ring-[#C85A17]"
                >
                  {tasks.map((t) => (
                    <option key={t.id} value={t.id}>
                      Mês {t.month} · {t.title} ({t.status === 'completed' ? 'Concluída' : t.status === 'in_progress' ? 'Em andamento' : 'Pendente'})
                    </option>
                  ))}
                </select>
              ) : (
                <p className="text-xs text-[#8D7B70] italic">
                  Nenhuma aula salva no momento. Você pode adicionar uma atividade livre abaixo.
                </p>
              )}
            </div>
          ) : (
            <div>
              <label htmlFor="custom-title" className="block text-xs font-semibold text-[#8D7B70] mb-1.5">
                O que você vai estudar?
              </label>
              <input
                id="custom-title"
                type="text"
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                placeholder="Ex: Exercícios de lógica no LeetCode, Leitura de documentação..."
                maxLength={180}
                className="w-full bg-white border border-[#E6E0D6] rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-[#1F140E] placeholder-[#A8988B] focus:outline-none focus:border-[#C85A17] focus:ring-1 focus:ring-[#C85A17]"
              />
            </div>
          )}

          {/* Prioridade */}
          <div>
            <label className="block text-xs font-semibold text-[#8D7B70] mb-1.5">
              Prioridade
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'alta', label: 'Alta', color: 'border-[#C85A17] text-[#C85A17] bg-[#C85A17]/10' },
                  { id: 'media', label: 'Média', color: 'border-[#B36B00] text-[#B36B00] bg-[#B36B00]/10' },
                  { id: 'baixa', label: 'Baixa', color: 'border-[#6B5A50] text-[#6B5A50] bg-[#6B5A50]/10' },
                ] as const
              ).map((p) => {
                const isSelected = priority === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPriority(p.id)}
                    className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                      isSelected
                        ? `${p.color} border-current shadow-xs`
                        : 'border-[#E6E0D6] bg-white text-[#6B5A50] hover:border-[#C85A17]/40'
                    }`}
                  >
                    <Flag className="w-3 h-3" />
                    <span>{p.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Duração Planejada */}
          <div>
            <label className="block text-xs font-semibold text-[#8D7B70] mb-1.5">
              Tempo Estimado
            </label>
            <div className="grid grid-cols-6 gap-1.5">
              {durationOptions.map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => setPlannedMinutes(mins)}
                  className={`py-2 rounded-xl border text-xs font-mono font-bold transition-all cursor-pointer ${
                    plannedMinutes === mins
                      ? 'border-[#C85A17] bg-[#C85A17] text-white shadow-xs'
                      : 'border-[#E6E0D6] bg-white text-[#1F140E] hover:border-[#C85A17]/40'
                  }`}
                >
                  {mins}m
                </button>
              ))}
            </div>
          </div>

          {/* Ações */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#E6E0D6]">
            <button
              type="button"
              onClick={onClose}
              className="btn-secondary-tactile px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="btn-tactile px-6 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Adicionar ao Dia</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
