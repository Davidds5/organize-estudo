'use client';

import React, { useState } from 'react';
import { StudyDayRecord } from '@/types';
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
} from 'lucide-react';

interface HistoricoDiarioProps {
  history: StudyDayRecord[];
  quickSummary: string;
  onUpdateQuickSummary: (summary: string) => void;
}

export function HistoricoDiario({
  history,
  quickSummary,
  onUpdateQuickSummary,
}: HistoricoDiarioProps) {
  const [summaryInput, setSummaryInput] = useState(quickSummary);
  const [isSavedAlert, setIsSavedAlert] = useState(false);

  const handleSaveSummary = () => {
    onUpdateQuickSummary(summaryInput);
    setIsSavedAlert(true);
    setTimeout(() => setIsSavedAlert(false), 2000);
  };

  const totalHours = history.reduce((acc, cur) => acc + cur.hours, 0);
  const avgHours = history.length > 0 ? (totalHours / history.length).toFixed(1) : '0';

  return (
    <div className="space-y-6">
      {/* =========================================================================
          BLOCO DE RESUMO RÁPIDO / CADERNO DO MOMENTO
          ========================================================================= */}
      <div className="bg-card rounded-2xl p-5 border border-surface-border shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-terracotta" />
            <h2 className="text-sm sm:text-base font-bold text-coffee">
              Caderno de Foco / Resumo do Momento
            </h2>
          </div>
          {isSavedAlert && (
            <span className="text-xs text-emerald-700 font-bold flex items-center gap-1 animate-fade-in">
              <CheckCircle2 className="w-3.5 h-3.5" /> Salvo!
            </span>
          )}
        </div>

        <p className="text-xs text-coffee-muted">
          Espaço para você anotar seu objetivo principal de hoje, lembretes de sintaxe ou a regra de ouro da semana.
        </p>

        <textarea
          rows={3}
          value={summaryInput}
          onChange={(e) => setSummaryInput(e.target.value)}
          placeholder="Ex: Não usar any em TypeScript. Dominar reduce com acumulador de objetos. Blindagem dopaminérgica total!"
          className="w-full px-3.5 py-2.5 bg-canvas rounded-xl border border-surface-border focus:border-terracotta focus:outline-none text-xs sm:text-sm text-coffee font-medium resize-none"
        />

        <div className="flex justify-end">
          <button
            onClick={handleSaveSummary}
            className="btn-tactile px-4 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5"
          >
            <Save className="w-3.5 h-3.5" />
            Salvar Resumo
          </button>
        </div>
      </div>

      {/* =========================================================================
          ESTATÍSTICAS RÁPIDAS DO HISTÓRICO
          ========================================================================= */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <div className="bg-card p-4 rounded-2xl border border-surface-border">
          <span className="text-xs text-coffee-faint font-medium">Dias Registrados:</span>
          <div className="text-2xl font-extrabold text-coffee font-mono tabular-nums mt-0.5">
            {history.length}
          </div>
          <span className="text-[10px] text-coffee-muted">sessões salvas</span>
        </div>

        <div className="bg-card p-4 rounded-2xl border border-surface-border">
          <span className="text-xs text-coffee-faint font-medium">Horas Registradas:</span>
          <div className="text-2xl font-extrabold text-terracotta font-mono tabular-nums mt-0.5">
            {totalHours.toFixed(1)}h
          </div>
          <span className="text-[10px] text-coffee-muted">no aplicativo</span>
        </div>

        <div className="col-span-2 sm:col-span-1 bg-card p-4 rounded-2xl border border-surface-border flex sm:flex-col justify-between items-center sm:items-start">
          <span className="text-xs text-coffee-faint font-medium">Média por Sessão:</span>
          <div className="text-xl sm:text-2xl font-extrabold text-[#A25265] font-mono tabular-nums mt-0.5">
            {avgHours}h/dia
          </div>
          <span className="text-[10px] text-coffee-muted">ritmo consistente</span>
        </div>
      </div>

      {/* =========================================================================
          LISTA DOS DIAS ESTUDADOS (HISTÓRICO COMPLETO)
          ========================================================================= */}
      <div className="space-y-3">
        <h3 className="text-xs font-bold text-coffee-muted uppercase tracking-wider px-1">
          Histórico de Registros (Mais Recentes Primeiro):
        </h3>

        {history.length === 0 ? (
          <div className="bg-card rounded-2xl p-8 text-center border border-surface-border text-coffee-muted text-sm">
            Nenhum dia de estudo registrado ainda. Clique em "+ Registrar Hoje" para fazer o primeiro!
          </div>
        ) : (
          history.map((record) => {
            const dateParts = record.date.split('-');
            const formattedDate =
              dateParts.length === 3
                ? `${dateParts[2]}/${dateParts[1]}/${dateParts[0]}`
                : record.date;

            return (
              <div
                key={record.id}
                className="bg-card rounded-2xl p-4 sm:p-5 border border-surface-border shadow-xs space-y-3"
              >
                {/* Linha 1: Data, Tipo e Horas */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-surface-border/60 pb-2.5">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-terracotta" />
                    <span className="font-extrabold text-coffee font-mono text-sm sm:text-base">
                      {formattedDate}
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

                  <div className="flex items-center gap-3">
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
                  </div>
                </div>

                {/* Linha 2: Badges dos Tópicos Estudados */}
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

                {/* Linha 3: Anotações do Dia */}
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
    </div>
  );
}

