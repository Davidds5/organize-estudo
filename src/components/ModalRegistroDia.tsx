'use client';

import React, { useState } from 'react';
import { StudyDayRecord, StudyTask } from '@/types';
import { getTodayDateString } from '@/lib/storage';
import {
  X,
  PlusCircle,
  Calendar,
  Clock,
  Briefcase,
  Sun,
  Star,
  Tag,
  Check,
  Layers,
} from 'lucide-react';

interface ModalRegistroDiaProps {
  isOpen: boolean;
  onClose: () => void;
  onSaveRecord: (record: Omit<StudyDayRecord, 'id'>) => void;
  tasks: StudyTask[];
}

export function ModalRegistroDia({
  isOpen,
  onClose,
  onSaveRecord,
  tasks,
}: ModalRegistroDiaProps) {
  const [date, setDate] = useState(getTodayDateString());
  const [dayType, setDayType] = useState<'trabalho' | 'folga'>('trabalho');
  const [hours, setHours] = useState<number>(2.0);
  const [selectedTopics, setSelectedTopics] = useState<string[]>([]);
  const [customTopicInput, setCustomTopicInput] = useState('');
  const [rating, setRating] = useState<number>(9);
  const [notes, setNotes] = useState('');
  const [selectedTaskId, setSelectedTaskId] = useState<string>('');

  if (!isOpen) return null;

  // Sugestões de tópicos
  const inProgressTasks = tasks.filter((t) => t.status === 'in_progress');
  const suggestedTopics = [
    ...inProgressTasks.map((t) => t.title),
    'Docker Compose & Postgres Local',
    'JavaScript Objetos e Prototypes (Aula 91)',
    'Next.js 15 App Router & Server Actions',
    'Spring Boot 3 REST & Flyway',
  ].slice(0, 5);

  const handleToggleTopic = (topic: string) => {
    if (selectedTopics.includes(topic)) {
      setSelectedTopics(selectedTopics.filter((t) => t !== topic));
    } else {
      setSelectedTopics([...selectedTopics, topic]);
    }
  };

  const handleAddCustomTopic = () => {
    if (customTopicInput.trim() && !selectedTopics.includes(customTopicInput.trim())) {
      setSelectedTopics([...selectedTopics, customTopicInput.trim()]);
      setCustomTopicInput('');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (hours <= 0) return;

    const taskObj = tasks.find((t) => t.id === selectedTaskId);

    onSaveRecord({
      date,
      dayType,
      hours: Number(hours.toFixed(1)),
      topics: selectedTopics.length > 0 ? selectedTopics : ['Estudo focado'],
      rating,
      notes: notes.trim(),
      taskId: taskObj?.id,
      taskTitle: taskObj?.title,
    });

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-card w-full max-w-lg rounded-2xl sm:rounded-3xl border border-surface-border shadow-2xl p-5 sm:p-6 space-y-4 my-auto">
        {/* Topo do Modal */}
        <div className="flex items-center justify-between border-b border-surface-border pb-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-terracotta/10 flex items-center justify-center text-terracotta">
              <PlusCircle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-coffee">
                Registrar Dia de Estudo
              </h3>
              <p className="text-[11px] text-coffee-muted">
                Preste contas da sua dedicação hoje rumo aos 180 dias.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="text-coffee-faint hover:text-coffee p-1 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Formulário */}
        <form onSubmit={handleSubmit} className="space-y-4 text-xs sm:text-sm">
          {/* Linha 1: Data e Tipo de Dia */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-coffee mb-1 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-terracotta" />
                Data:
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 bg-canvas rounded-xl border border-surface-border focus:border-terracotta focus:outline-none text-coffee font-mono font-medium"
              />
            </div>

            <div>
              <label className="block font-bold text-coffee mb-1">Tipo de Dia:</label>
              <div className="grid grid-cols-2 gap-1 bg-canvas p-1 rounded-xl border border-surface-border">
                <button
                  type="button"
                  onClick={() => setDayType('trabalho')}
                  className={`py-1 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1 ${
                    dayType === 'trabalho' ? 'btn-tactile' : 'text-coffee-muted'
                  }`}
                >
                  <Briefcase className="w-3 h-3" /> Trab
                </button>
                <button
                  type="button"
                  onClick={() => setDayType('folga')}
                  className={`py-1 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1 ${
                    dayType === 'folga' ? 'btn-tactile' : 'text-coffee-muted'
                  }`}
                >
                  <Sun className="w-3 h-3" /> Folga
                </button>
              </div>
            </div>
          </div>

          {/* Linha 2: Quantas Horas Estudou */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="font-bold text-coffee flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-terracotta" />
                Horas Estudadas Efetivas:
              </label>
              <span className="font-mono font-bold text-terracotta text-sm">
                {hours.toFixed(1)} horas
              </span>
            </div>

            <div className="flex items-center gap-2 mb-2">
              <input
                type="number"
                step="0.5"
                min="0.5"
                max="16"
                required
                value={hours}
                onChange={(e) => setHours(Number(e.target.value))}
                className="w-24 px-3 py-2 bg-canvas rounded-xl border border-surface-border focus:border-terracotta focus:outline-none text-coffee font-mono font-bold text-center"
              />

              {/* Botões de Atalho Rápido */}
              <div className="flex flex-wrap gap-1 flex-1">
                {[1, 1.5, 2, 3, 4].map((h) => (
                  <button
                    key={h}
                    type="button"
                    onClick={() => setHours(h)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold border ${
                      hours === h
                        ? 'bg-terracotta text-white border-terracotta'
                        : 'bg-canvas text-coffee-muted border-surface-border hover:border-terracotta'
                    }`}
                  >
                    {h}h
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Linha 3: Vincular a uma Aula */}
          <div>
            <label className="block font-bold text-coffee mb-1 flex items-center gap-1">
              <Layers className="w-3.5 h-3.5 text-terracotta" />
              Vincular a uma Aula da Trilha (Opcional):
            </label>
            <select
              value={selectedTaskId}
              onChange={(e) => setSelectedTaskId(e.target.value)}
              className="w-full px-3 py-2 bg-canvas rounded-xl border border-surface-border text-coffee font-medium text-xs truncate"
            >
              <option value="">Nenhuma aula específica</option>
              {tasks.map((t) => (
                <option key={t.id} value={t.id}>
                  Mês {t.month} - {t.title}
                </option>
              ))}
            </select>
          </div>

          {/* Linha 4: Tópicos Estudados */}
          <div>
            <label className="block font-bold text-coffee mb-1 flex items-center gap-1">
              <Tag className="w-3.5 h-3.5 text-terracotta" />
              O que você estudou? (Selecione ou digite):
            </label>

            <div className="flex flex-wrap gap-1.5 mb-2">
              {suggestedTopics.map((topic, i) => {
                const isSelected = selectedTopics.includes(topic);
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => handleToggleTopic(topic)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all border ${
                      isSelected
                        ? 'bg-terracotta text-white border-terracotta shadow-xs'
                        : 'bg-canvas text-coffee-muted border-surface-border hover:text-coffee'
                    }`}
                  >
                    {isSelected && <Check className="w-3 h-3 inline mr-1" />}
                    {topic}
                  </button>
                );
              })}
            </div>

            <div className="flex gap-1.5">
              <input
                type="text"
                placeholder="Adicionar outro tópico..."
                value={customTopicInput}
                onChange={(e) => setCustomTopicInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddCustomTopic();
                  }
                }}
                className="flex-1 px-3 py-1.5 bg-canvas rounded-xl border border-surface-border focus:border-terracotta focus:outline-none text-coffee font-medium text-xs"
              />
              <button
                type="button"
                onClick={handleAddCustomTopic}
                className="btn-secondary-tactile px-3 py-1.5 rounded-xl text-xs font-bold"
              >
                + Incluir
              </button>
            </div>
          </div>

          {/* Linha 5: Avaliação do Dia (1 a 10) */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="font-bold text-coffee flex items-center gap-1">
                <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                Nota de Produtividade Hoje:
              </label>
              <span className="font-mono font-bold text-coffee">{rating}/10</span>
            </div>

            <div className="flex items-center justify-between gap-1 bg-canvas p-1.5 rounded-xl border border-surface-border">
              {[5, 6, 7, 8, 9, 10].map((score) => (
                <button
                  key={score}
                  type="button"
                  onClick={() => setRating(score)}
                  className={`flex-1 py-1 rounded-lg text-xs font-mono font-bold transition-all ${
                    rating === score
                      ? 'bg-amber-500 text-white shadow-xs'
                      : 'text-coffee-muted hover:text-coffee'
                  }`}
                >
                  {score}
                </button>
              ))}
            </div>
          </div>

          {/* Linha 6: Notas & Reflexões */}
          <div>
            <label className="block font-bold text-coffee mb-1">
              Anotações do Dia / Observações:
            </label>
            <textarea
              rows={2}
              placeholder="Ex: Treino matinal concluído, 2h de código antes do trabalho..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3 py-2 bg-canvas rounded-xl border border-surface-border focus:border-terracotta focus:outline-none text-coffee font-medium resize-none"
            />
          </div>

          {/* Ações */}
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-surface-border">
            <button
              type="button"
              onClick={onClose}
              className="btn-secondary-tactile px-4 py-2 rounded-xl text-xs font-bold"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="btn-tactile px-6 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5"
            >
              <Check className="w-4 h-4" />
              Confirmar Registro
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
