'use client';

import React, { useState } from 'react';
import { StudyDayRecord, StudyTask } from '@/types';
import { formatDateBr } from '@/lib/storage';
import {
  Calendar,
  Clock,
  Star,
  FileText,
  Save,
  CheckCircle2,
  Tag,
  Briefcase,
  Sun,
  Edit2,
  Trash2,
  Filter,
  Layers,
  X,
  Check,
} from 'lucide-react';

interface HistoricoDiarioProps {
  history: StudyDayRecord[];
  tasks: StudyTask[];
  quickSummary: string;
  onUpdateQuickSummary: (summary: string) => void;
  onEditRecord: (record: StudyDayRecord) => void;
  onDeleteRecord: (id: string) => void;
  avgHoursPerSession: number;
  avgHoursPerStudyDay: number;
  onOpenRegistroModal?: () => void;
}

export function HistoricoDiario({
  history,
  tasks,
  quickSummary,
  onUpdateQuickSummary,
  onEditRecord,
  onDeleteRecord,
  avgHoursPerSession,
  avgHoursPerStudyDay,
  onOpenRegistroModal,
}: HistoricoDiarioProps) {
  const [summaryInput, setSummaryInput] = useState(quickSummary);
  const [isSavedAlert, setIsSavedAlert] = useState(false);

  // Filtros
  const [periodFilter, setPeriodFilter] = useState<'all' | '7days' | '30days' | 'month'>('all');
  const [tagFilter, setTagFilter] = useState<string>('all');

  // Estado para Edição
  const [editingRecord, setEditingRecord] = useState<StudyDayRecord | null>(null);

  // Estado para Confirmação de Exclusão
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const handleSaveSummary = () => {
    onUpdateQuickSummary(summaryInput);
    setIsSavedAlert(true);
    setTimeout(() => setIsSavedAlert(false), 2000);
  };

  // Coleta todas as tags únicas
  const allTags = Array.from(
    new Set(
      history.flatMap((r) => r.topics || []).map((t) => t.trim()).filter(Boolean)
    )
  );

  // Filtragem
  const now = new Date();
  const filteredHistory = history.filter((record) => {
    // Filtro por período
    if (periodFilter !== 'all') {
      const recDate = new Date(record.date + 'T00:00:00');
      const diffDays = Math.floor((now.getTime() - recDate.getTime()) / (1000 * 60 * 60 * 24));

      if (periodFilter === '7days' && diffDays > 7) return false;
      if (periodFilter === '30days' && diffDays > 30) return false;
      if (periodFilter === 'month') {
        const isCurrentMonth =
          recDate.getMonth() === now.getMonth() && recDate.getFullYear() === now.getFullYear();
        if (!isCurrentMonth) return false;
      }
    }

    // Filtro por tag
    if (tagFilter !== 'all') {
      if (!record.topics || !record.topics.includes(tagFilter)) return false;
    }

    return true;
  });

  const totalFilteredHours = filteredHistory.reduce((acc, cur) => acc + cur.hours, 0);

  const handleConfirmEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRecord) return;
    onEditRecord(editingRecord);
    setEditingRecord(null);
  };

  return (
    <div className="space-y-6">
      {/* =========================================================================
          CADERNO DE FOCO (COMPACTO)
          ========================================================================= */}
      <div className="bg-card rounded-2xl p-4 sm:p-5 border border-surface-border shadow-xs space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-terracotta" />
            <h2 className="text-sm font-semibold text-coffee">
              Caderno de foco
            </h2>
          </div>
          {isSavedAlert && (
            <span className="text-xs text-emerald-700 font-bold flex items-center gap-1 animate-fade-in">
              <CheckCircle2 className="w-3.5 h-3.5" /> Salvo!
            </span>
          )}
        </div>

        <textarea
          rows={2}
          value={summaryInput}
          onChange={(e) => setSummaryInput(e.target.value)}
          placeholder="Anotações de foco, atalhos ou regras de ouro da semana..."
          className="w-full px-3 py-2 bg-canvas rounded-xl border border-surface-border focus:border-terracotta focus:outline-none text-xs sm:text-sm text-coffee font-medium resize-none min-h-[58px]"
        />

        <div className="flex justify-end">
          <button
            onClick={handleSaveSummary}
            className="btn-tactile px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            Salvar
          </button>
        </div>
      </div>

      {/* =========================================================================
          ESTATÍSTICAS RÁPIDAS (OCULTAS ENQUANTO NÃO HOUVER REGISTROS)
          ========================================================================= */}
      {history.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-card p-3 sm:p-3.5 rounded-2xl border border-surface-border">
            <span className="text-[11px] text-coffee-muted font-medium block">Total de sessões:</span>
            <div className="text-xl sm:text-2xl font-bold text-coffee font-mono tabular-nums mt-0.5">
              {history.length}
            </div>
            <span className="text-[10px] text-coffee-muted">registros salvos</span>
          </div>

          <div className="bg-card p-3 sm:p-3.5 rounded-2xl border border-surface-border">
            <span className="text-[11px] text-coffee-muted font-medium block">Horas acumuladas:</span>
            <div className="text-xl sm:text-2xl font-bold text-terracotta font-mono tabular-nums mt-0.5">
              {history.reduce((a, b) => a + b.hours, 0).toFixed(1)}h
            </div>
            <span className="text-[10px] text-coffee-muted">de estudo real</span>
          </div>

          <div className="bg-card p-3 sm:p-3.5 rounded-2xl border border-surface-border">
            <span className="text-[11px] text-coffee-muted font-medium block">Média por sessão:</span>
            <div className="text-xl sm:text-2xl font-bold text-[#8E3608] font-mono tabular-nums mt-0.5">
              {avgHoursPerSession}h
            </div>
            <span className="text-[10px] text-coffee-muted">a cada lançamento</span>
          </div>

          <div className="bg-card p-3 sm:p-3.5 rounded-2xl border border-surface-border">
            <span className="text-[11px] text-coffee-muted font-medium block">Média por dia ativo:</span>
            <div className="text-xl sm:text-2xl font-bold text-coffee font-mono tabular-nums mt-0.5">
              {avgHoursPerStudyDay}h
            </div>
            <span className="text-[10px] text-coffee-muted">em dias com estudo</span>
          </div>
        </div>
      )}

      {/* =========================================================================
          BARRA DE FILTROS (APENAS SE HOUVER REGISTROS)
          ========================================================================= */}
      {history.length > 0 && (
        <div className="bg-card rounded-2xl p-3.5 sm:p-4 border border-surface-border shadow-xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="font-semibold text-coffee flex items-center gap-1">
                <Filter className="w-3.5 h-3.5 text-terracotta" /> Período:
              </span>
              <button
                onClick={() => setPeriodFilter('all')}
                className={`px-2.5 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                  periodFilter === 'all'
                    ? 'btn-tactile text-white'
                    : 'bg-canvas text-coffee-muted hover:text-coffee border border-surface-border'
                }`}
              >
                Todos ({history.length})
              </button>
              <button
                onClick={() => setPeriodFilter('7days')}
                className={`px-2.5 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                  periodFilter === '7days'
                    ? 'btn-tactile text-white'
                    : 'bg-canvas text-coffee-muted hover:text-coffee border border-surface-border'
                }`}
              >
                Últimos 7 dias
              </button>
              <button
                onClick={() => setPeriodFilter('30days')}
                className={`px-2.5 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                  periodFilter === '30days'
                    ? 'btn-tactile text-white'
                    : 'bg-canvas text-coffee-muted hover:text-coffee border border-surface-border'
                }`}
              >
                Últimos 30 dias
              </button>
              <button
                onClick={() => setPeriodFilter('month')}
                className={`px-2.5 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                  periodFilter === 'month'
                    ? 'btn-tactile text-white'
                    : 'bg-canvas text-coffee-muted hover:text-coffee border border-surface-border'
                }`}
              >
                Este mês
              </button>
            </div>

            <div className="text-xs font-mono text-coffee-muted">
              Filtrado: <strong className="text-terracotta font-bold">{totalFilteredHours.toFixed(1)}h</strong> ({filteredHistory.length} registros)
            </div>
          </div>

          {/* Filtro por Tags */}
          {allTags.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto pt-2 border-t border-surface-border/60 scrollbar-none text-xs">
              <span className="text-coffee-muted font-semibold flex-shrink-0">Tag:</span>
              <button
                onClick={() => setTagFilter('all')}
                className={`px-2 py-0.5 rounded-md font-semibold text-[11px] whitespace-nowrap cursor-pointer ${
                  tagFilter === 'all'
                    ? 'bg-coffee text-white'
                    : 'bg-canvas text-coffee-muted hover:text-coffee border border-surface-border'
                }`}
              >
                Todas
              </button>
              {allTags.map((t, idx) => (
                <button
                  key={idx}
                  onClick={() => setTagFilter(t)}
                  className={`px-2 py-0.5 rounded-md font-semibold text-[11px] whitespace-nowrap cursor-pointer ${
                    tagFilter === t
                      ? 'bg-terracotta text-white'
                      : 'bg-canvas text-coffee-muted hover:text-coffee border border-surface-border'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* =========================================================================
          LISTA DOS REGISTROS COM EDIÇÃO E EXCLUSÃO
          ========================================================================= */}
      <div className="space-y-3">
        {history.length === 0 ? (
          <div className="bg-card rounded-2xl p-6 sm:p-8 text-center border border-surface-border space-y-3 shadow-xs">
            <p className="text-xs sm:text-sm font-medium text-coffee">
              Nenhum estudo registrado ainda.
            </p>
            {onOpenRegistroModal && (
              <button
                type="button"
                onClick={onOpenRegistroModal}
                className="btn-tactile px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <Clock className="w-3.5 h-3.5" />
                <span>Registrar estudo</span>
              </button>
            )}
          </div>
        ) : filteredHistory.length === 0 ? (
          <div className="bg-card rounded-2xl p-8 text-center border border-surface-border text-coffee-muted text-sm">
            Nenhum registro encontrado para este filtro de busca.
          </div>
        ) : (
          filteredHistory.map((record) => {
            return (
              <div
                key={record.id}
                className="bg-card rounded-2xl p-4 sm:p-5 border border-surface-border shadow-xs space-y-3"
              >
                {/* Linha 1: Data, Tipo, Horas e Botões de Edição/Exclusão */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-surface-border/60 pb-2.5">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-terracotta" />
                    <span className="font-extrabold text-coffee font-mono text-sm sm:text-base">
                      {formatDateBr(record.date)}
                    </span>

                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold flex items-center gap-1 ${
                        record.dayType === 'trabalho'
                          ? 'bg-amber-100 text-amber-900 border border-amber-200'
                          : 'bg-emerald-100 text-emerald-900 border border-emerald-200'
                      }`}
                    >
                      {record.dayType === 'trabalho' ? (
                        <>
                          <Briefcase className="w-3 h-3" /> Trabalho
                        </>
                      ) : (
                        <>
                          <Sun className="w-3 h-3" /> Folga
                        </>
                      )}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 sm:gap-3">
                    <div className="flex items-center gap-1 text-xs sm:text-sm font-extrabold text-coffee font-mono tabular-nums">
                      <Clock className="w-3.5 h-3.5 text-terracotta" />
                      {record.hours.toFixed(1)} horas
                    </div>

                    {record.rating && (
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-canvas border border-surface-border text-coffee flex items-center gap-1">
                        <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                        {record.rating}/10
                      </span>
                    )}

                    {/* Botões Táteis de Edição e Exclusão */}
                    <div className="flex items-center gap-1 pl-1 border-l border-surface-border">
                      <button
                        onClick={() => setEditingRecord({ ...record })}
                        className="btn-secondary-tactile p-1.5 rounded-lg text-coffee-muted hover:text-coffee"
                        title="Editar Registro"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>

                      <button
                        onClick={() => setDeletingId(record.id)}
                        className="btn-secondary-tactile p-1.5 rounded-lg text-red-700 hover:text-red-900 border-red-200 hover:border-red-400"
                        title="Excluir Registro"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Linha 2: Aula Vinculada (se houver) */}
                {record.taskTitle && (
                  <div className="flex items-center gap-1.5 text-xs text-coffee font-semibold bg-terracotta/5 px-2.5 py-1 rounded-lg border border-terracotta/15">
                    <Layers className="w-3.5 h-3.5 text-terracotta" />
                    <span>Aula Vinculada:</span>
                    <span className="text-terracotta truncate">{record.taskTitle}</span>
                  </div>
                )}

                {/* Linha 3: Badges dos Tópicos Estudados */}
                {record.topics && record.topics.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Tag className="w-3.5 h-3.5 text-coffee-faint" />
                    {record.topics.map((t, idx) => (
                      <span
                        key={idx}
                        className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-surface-muted text-coffee border border-surface-border"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                )}

                {/* Linha 4: Anotações do Dia */}
                {record.notes && (
                  <p className="text-xs text-coffee-muted leading-relaxed bg-canvas p-3 rounded-xl border border-surface-border/80">
                    {record.notes}
                  </p>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* =========================================================================
          MODAL DE CONFIRMAÇÃO TÁTIL DE EXCLUSÃO
          ========================================================================= */}
      {deletingId && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-card w-full max-w-sm rounded-2xl sm:rounded-3xl border border-surface-border shadow-2xl p-5 space-y-4 text-center">
            <div className="w-12 h-12 rounded-full bg-red-100 text-red-700 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-base font-bold text-coffee">Excluir este Registro?</h4>
              <p className="text-xs text-coffee-muted mt-1">
                As horas e o dia estudado serão recalculados automaticamente. Você terá 5 segundos para desfazer se mudar de ideia.
              </p>
            </div>
            <div className="flex items-center justify-center gap-2 pt-2">
              <button
                onClick={() => setDeletingId(null)}
                className="btn-secondary-tactile px-4 py-2 rounded-xl text-xs font-bold"
              >
                Cancelar
              </button>
              <button
                onClick={() => {
                  onDeleteRecord(deletingId);
                  setDeletingId(null);
                }}
                className="btn-tactile px-5 py-2 rounded-xl text-xs font-bold bg-red-600 hover:bg-red-700"
              >
                Confirmar Exclusão
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL DE EDIÇÃO DE REGISTRO
          ========================================================================= */}
      {editingRecord && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-card w-full max-w-lg rounded-2xl sm:rounded-3xl border border-surface-border shadow-2xl p-5 sm:p-6 space-y-4 my-auto">
            <div className="flex items-center justify-between border-b border-surface-border pb-3">
              <h3 className="text-base sm:text-lg font-bold text-coffee flex items-center gap-2">
                <Edit2 className="w-4 h-4 text-terracotta" />
                Editar Registro de Estudo
              </h3>
              <button
                onClick={() => setEditingRecord(null)}
                className="text-coffee-faint hover:text-coffee p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmEdit} className="space-y-4 text-xs sm:text-sm">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-coffee mb-1">Data:</label>
                  <input
                    type="date"
                    required
                    value={editingRecord.date}
                    onChange={(e) =>
                      setEditingRecord({ ...editingRecord, date: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-canvas rounded-xl border border-surface-border font-mono font-medium text-coffee"
                  />
                </div>

                <div>
                  <label className="block font-bold text-coffee mb-1">Tipo de Dia:</label>
                  <select
                    value={editingRecord.dayType}
                    onChange={(e) =>
                      setEditingRecord({
                        ...editingRecord,
                        dayType: e.target.value as 'trabalho' | 'folga',
                      })
                    }
                    className="w-full px-3 py-2 bg-canvas rounded-xl border border-surface-border font-medium text-coffee"
                  >
                    <option value="trabalho">💼 Trabalho</option>
                    <option value="folga">🏖️ Folga</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-coffee mb-1">Horas Estudadas:</label>
                  <input
                    type="number"
                    step="0.5"
                    min="0.1"
                    max="16"
                    required
                    value={editingRecord.hours}
                    onChange={(e) =>
                      setEditingRecord({
                        ...editingRecord,
                        hours: Number(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 bg-canvas rounded-xl border border-surface-border font-mono font-bold text-coffee"
                  />
                </div>

                <div>
                  <label className="block font-bold text-coffee mb-1">Nota (1 a 10):</label>
                  <input
                    type="number"
                    min="1"
                    max="10"
                    value={editingRecord.rating || 8}
                    onChange={(e) =>
                      setEditingRecord({
                        ...editingRecord,
                        rating: Number(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 bg-canvas rounded-xl border border-surface-border font-mono font-bold text-coffee"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-coffee mb-1">Aula Vinculada:</label>
                <select
                  value={editingRecord.taskId || ''}
                  onChange={(e) => {
                    const selTask = tasks.find((t) => t.id === e.target.value);
                    setEditingRecord({
                      ...editingRecord,
                      taskId: selTask?.id,
                      taskTitle: selTask?.title,
                    });
                  }}
                  className="w-full px-3 py-2 bg-canvas rounded-xl border border-surface-border font-medium text-coffee text-xs truncate"
                >
                  <option value="">Nenhuma aula específica</option>
                  {tasks.map((t) => (
                    <option key={t.id} value={t.id}>
                      Mês {t.month} - {t.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-coffee mb-1">
                  Tags / Tópicos (separados por vírgula):
                </label>
                <input
                  type="text"
                  value={editingRecord.topics ? editingRecord.topics.join(', ') : ''}
                  onChange={(e) =>
                    setEditingRecord({
                      ...editingRecord,
                      topics: e.target.value
                        .split(',')
                        .map((t) => t.trim())
                        .filter(Boolean),
                    })
                  }
                  className="w-full px-3 py-2 bg-canvas rounded-xl border border-surface-border font-medium text-coffee"
                />
              </div>

              <div>
                <label className="block font-bold text-coffee mb-1">Anotações / Diário:</label>
                <textarea
                  rows={3}
                  value={editingRecord.notes || ''}
                  onChange={(e) =>
                    setEditingRecord({ ...editingRecord, notes: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-canvas rounded-xl border border-surface-border font-medium text-coffee resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-surface-border">
                <button
                  type="button"
                  onClick={() => setEditingRecord(null)}
                  className="btn-secondary-tactile px-4 py-2 rounded-xl text-xs font-bold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="btn-tactile px-6 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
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
