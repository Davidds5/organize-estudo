'use client';

import React, { useState } from 'react';
import { StudyDayRecord, StudyTask } from '@/types';
import { getTodayDateString } from '@/lib/storage';
import {
  X,
  PlusCircle,
  Calendar,
  Clock,
  Star,
  Check,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { triggerHaptic } from '@/utils/haptics';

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
  const [hours, setHours] = useState<number>(2.0);
  const [topicInput, setTopicInput] = useState('');
  const [selectedTaskId, setSelectedTaskId] = useState<string>('');

  // Opções avançadas retraídas por padrão (para não sobrecarregar visualmente)
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [date, setDate] = useState(getTodayDateString());
  const [dayType, setDayType] = useState<'trabalho' | 'folga'>('trabalho');
  const [rating, setRating] = useState<number>(9);
  const [notes, setNotes] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (hours <= 0) return;
    triggerHaptic(10);

    const taskObj = tasks.find((t) => t.id === selectedTaskId);
    const finalTopic = topicInput.trim() || taskObj?.title || 'Estudo Focado';

    onSaveRecord({
      date,
      dayType,
      hours: Number(hours.toFixed(1)),
      topics: [finalTopic],
      rating,
      notes: notes.trim(),
      taskId: taskObj?.id,
      taskTitle: taskObj?.title,
      source: 'manual',
    });

    // Reset simples
    setTopicInput('');
    setNotes('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-modal-backdrop">
      <div className="bg-card w-full max-w-md rounded-3xl border border-surface-border shadow-xl p-5 sm:p-6 space-y-4 my-auto animate-modal-card">
        {/* Cabeçalho Minimalista */}
        <div className="flex items-center justify-between border-b border-surface-border/60 pb-3">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-terracotta/10 text-terracotta flex items-center justify-center">
              <PlusCircle className="w-4 h-4" />
            </div>
            <h3 className="text-base font-bold text-coffee">
              Registrar Estudo de Hoje
            </h3>
          </div>

          <button
            onClick={onClose}
            className="text-coffee-faint hover:text-coffee p-1 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Formulário Limpo e Rápido */}
        <form onSubmit={handleSubmit} className="space-y-4 text-xs sm:text-sm">
          {/* 1. SELEÇÃO DE HORAS RÁPIDA */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <label className="font-bold text-coffee flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-terracotta" />
                Quantas horas você estudou?
              </label>
              <span className="font-mono font-extrabold text-terracotta text-sm">
                {hours}h
              </span>
            </div>

            {/* Chips Grandes Táteis de Horas */}
            <div className="grid grid-cols-5 gap-1.5">
              {[1, 1.5, 2, 3, 4].map((h) => (
                <button
                  key={h}
                  type="button"
                  onClick={() => setHours(h)}
                  className={`py-2 rounded-xl text-xs font-mono font-bold transition-all ${hours === h
                    ? 'btn-tactile text-white shadow-xs'
                    : 'bg-canvas text-coffee-muted hover:text-coffee border border-surface-border'
                    }`}
                >
                  {h}h
                </button>
              ))}
            </div>

            <p className="text-[11px] text-coffee-muted leading-relaxed pt-1">
              Horas manuais contam 100% no seu progresso pessoal e gráficos. No ranking público da comunidade, contam no máximo 2h por dia para manter a disputa justa.
            </p>
          </div>

          {/* 2. O QUE ESTUDOU (INPUT DIRETO) */}
          <div className="space-y-1">
            <label className="font-bold text-coffee block text-xs">
              O que você estudou?
            </label>
            <input
              type="text"
              required
              placeholder="Ex: Prototypes em JavaScript e Docker Compose"
              value={topicInput}
              onChange={(e) => setTopicInput(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-canvas rounded-xl border border-surface-border focus:border-terracotta focus:outline-none text-coffee font-medium text-xs sm:text-sm placeholder:text-coffee-faint/60"
            />
          </div>

          {/* 3. VINCULAR AULA (OPCIONAL ENXUTO) */}
          {tasks.length > 0 && (
            <div className="space-y-1">
              <label className="font-semibold text-coffee-muted block text-[11px]">
                Vincular a uma aula da trilha (opcional):
              </label>
              <select
                value={selectedTaskId}
                onChange={(e) => {
                  setSelectedTaskId(e.target.value);
                  const found = tasks.find((t) => t.id === e.target.value);
                  if (found && !topicInput) {
                    setTopicInput(found.title);
                  }
                }}
                className="w-full px-3 py-2 bg-canvas rounded-xl border border-surface-border text-xs text-coffee font-medium truncate focus:outline-none focus:border-terracotta"
              >
                <option value="">Nenhuma aula específica</option>
                {tasks.map((t) => (
                  <option key={t.id} value={t.id}>
                    Mês {t.month} • {t.title}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* 4. TOGGLE DISCRETO: MAIS DETALHES (DATA, NOTA, OBSERVAÇÃO) */}
          <div className="pt-1">
            <button
              type="button"
              onClick={() => setShowAdvanced(!showAdvanced)}
              className="text-xs text-coffee-faint hover:text-coffee font-semibold flex items-center gap-1 transition-colors"
            >
              {showAdvanced ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              {showAdvanced ? 'Ocultar opções extras' : '+ Mudar data, nota ou observação'}
            </button>

            {showAdvanced && (
              <div className="space-y-3 pt-3 mt-2 border-t border-surface-border/60 animate-fade-in text-xs">
                {/* Data e Tipo */}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-semibold text-coffee-muted mb-1 flex items-center gap-1">
                      <Calendar className="w-3 h-3 text-terracotta" /> Data:
                    </label>
                    <input
                      type="date"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="w-full px-2.5 py-1.5 bg-canvas rounded-lg border border-surface-border font-mono text-xs text-coffee"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-coffee-muted mb-1">Dia:</label>
                    <div className="grid grid-cols-2 gap-1 bg-canvas p-0.5 rounded-lg border border-surface-border">
                      <button
                        type="button"
                        onClick={() => setDayType('trabalho')}
                        className={`py-1 text-[11px] font-bold rounded ${dayType === 'trabalho' ? 'btn-tactile text-white' : 'text-coffee-muted'
                          }`}
                      >
                        Trab
                      </button>
                      <button
                        type="button"
                        onClick={() => setDayType('folga')}
                        className={`py-1 text-[11px] font-bold rounded ${dayType === 'folga' ? 'btn-tactile text-white' : 'text-coffee-muted'
                          }`}
                      >
                        Folga
                      </button>
                    </div>
                  </div>
                </div>

                {/* Nota de 1 a 10 */}
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <span className="font-semibold text-coffee-muted flex items-center gap-1">
                      <Star className="w-3 h-3 text-amber-500 fill-amber-500" /> Nota de foco:
                    </span>
                    <span className="font-mono font-bold text-coffee">{rating}/10</span>
                  </div>
                  <div className="grid grid-cols-6 gap-1">
                    {[5, 6, 7, 8, 9, 10].map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setRating(s)}
                        className={`py-1 text-xs font-mono font-bold rounded border ${rating === s
                          ? 'bg-amber-500 text-white border-amber-500'
                          : 'bg-canvas text-coffee-muted border-surface-border'
                          }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Anotações */}
                <div>
                  <label className="block font-semibold text-coffee-muted mb-1">
                    Observação rápida:
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Algum comentário sobre a sessão de hoje..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-canvas rounded-lg border border-surface-border text-xs text-coffee resize-none"
                  />
                </div>
              </div>
            )}
          </div>

          {/* BOTÃO PRINCIPAL CONFIRMAR */}
          <div className="pt-2 border-t border-surface-border/60 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="btn-secondary-tactile px-3.5 py-2 rounded-xl text-xs font-bold"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="btn-tactile px-5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5"
            >
              <Check className="w-4 h-4" />
              Salvar Estudo
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
