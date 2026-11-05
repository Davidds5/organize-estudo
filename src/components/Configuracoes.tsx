'use client';

import React, { useRef, useState } from 'react';
import { AppState, StudySettings } from '@/types';
import {
  Download,
  Upload,
  AlertTriangle,
  RotateCcw,
  ShieldCheck,
  Calendar,
  Save,
  CheckCircle2,
  HardDrive,
} from 'lucide-react';

interface ConfiguracoesProps {
  appState: AppState;
  onUpdateSettings: (settings: StudySettings) => void;
  onImportState: (state: AppState) => void;
  onResetData: () => void;
  isBackupWarning: boolean;
  onExportBackup: () => void;
}

export function Configuracoes({
  appState,
  onUpdateSettings,
  onImportState,
  onResetData,
  isBackupWarning,
  onExportBackup,
}: ConfiguracoesProps) {
  const [seedDays, setSeedDays] = useState(appState.settings.seedCompletedDays);
  const [targetDays, setTargetDays] = useState(appState.settings.totalTargetDays);
  const [workHours, setWorkHours] = useState(appState.settings.dailyWorkTargetHours);
  const [offHours, setOffHours] = useState(appState.settings.dailyOffTargetHours);
  const [saveAlert, setSaveAlert] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateSettings({
      ...appState.settings,
      seedCompletedDays: Number(seedDays),
      totalTargetDays: Number(targetDays),
      dailyWorkTargetHours: Number(workHours),
      dailyOffTargetHours: Number(offHours),
    });
    setSaveAlert(true);
    setTimeout(() => setSaveAlert(false), 2000);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const content = event.target?.result as string;
        const parsed = JSON.parse(content);
        if (parsed && parsed.settings && Array.isArray(parsed.tasks)) {
          onImportState(parsed);
          alert('✅ Backup importado com sucesso!');
        } else {
          alert('❌ Arquivo de backup inválido.');
        }
      } catch {
        alert('❌ Erro ao ler o arquivo JSON.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6">
      {/* Alerta de Backup */}
      {isBackupWarning ? (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-center justify-between gap-3 text-amber-900 shadow-sm">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0" />
            <p className="text-xs sm:text-sm font-medium">
              Faz mais de 7 dias desde o último backup. Faça o download do arquivo JSON para salvar seu progresso.
            </p>
          </div>
          <button
            onClick={onExportBackup}
            className="btn-tactile px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Backup Agora
          </button>
        </div>
      ) : (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex items-center gap-2.5 text-emerald-900 shadow-xs">
          <ShieldCheck className="w-5 h-5 text-emerald-600 flex-shrink-0" />
          <p className="text-xs sm:text-sm font-medium">
            Backup em dia! Último backup registrado recentemente.
          </p>
        </div>
      )}

      {/* =========================================================================
          EXPORTAÇÃO & IMPORTAÇÃO DE DADOS (JSON)
          ========================================================================= */}
      <div className="bg-card rounded-2xl p-5 border border-surface-border shadow-sm space-y-4">
        <div className="flex items-center gap-2">
          <HardDrive className="w-5 h-5 text-terracotta" />
          <h2 className="text-base sm:text-lg font-bold text-coffee">
            Backup & Sincronização Local (JSON)
          </h2>
        </div>

        <p className="text-xs text-coffee-muted">
          Seus dados são salvos no armazenamento local do navegador (localStorage). Para sincronizar entre o celular e o computador, ou garantir que nunca perca o histórico, use os botões abaixo:
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            onClick={onExportBackup}
            className="btn-tactile px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            Exportar Backup JSON
          </button>

          <button
            onClick={() => fileInputRef.current?.click()}
            className="btn-secondary-tactile px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2"
          >
            <Upload className="w-4 h-4" />
            Importar Arquivo JSON
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>
      </div>

      {/* =========================================================================
          AJUSTE DE PARÂMETROS DA JORNADA
          ========================================================================= */}
      <div className="bg-card rounded-2xl p-5 border border-surface-border shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Calendar className="w-5 h-5 text-terracotta" />
            <h2 className="text-base sm:text-lg font-bold text-coffee">
              Parâmetros da Jornada dos 180 Dias
            </h2>
          </div>
          {saveAlert && (
            <span className="text-xs text-emerald-700 font-bold flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" /> Atualizado!
            </span>
          )}
        </div>

        <form onSubmit={handleSaveSettings} className="space-y-4 text-xs sm:text-sm">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="block font-bold text-coffee">
                Dias Estudados Base (Seed Inicial):
              </label>
              <input
                type="number"
                min={0}
                max={365}
                value={seedDays}
                onChange={(e) => setSeedDays(Number(e.target.value))}
                className="w-full px-3 py-2 bg-canvas rounded-xl border border-surface-border font-mono font-bold text-coffee"
              />
              <span className="text-[11px] text-coffee-muted">
                Padrão oficial do Segundo Cérebro: 26 dias.
              </span>
            </div>

            <div className="space-y-1">
              <label className="block font-bold text-coffee">
                Meta Total de Dias da Jornada:
              </label>
              <input
                type="number"
                min={30}
                max={365}
                value={targetDays}
                onChange={(e) => setTargetDays(Number(e.target.value))}
                className="w-full px-3 py-2 bg-canvas rounded-xl border border-surface-border font-mono font-bold text-coffee"
              />
              <span className="text-[11px] text-coffee-muted">
                Meta do plano mestre: 180 dias de estudo efetivo.
              </span>
            </div>

            <div className="space-y-1">
              <label className="block font-bold text-coffee">
                Meta em Dia de Trabalho (horas/dia):
              </label>
              <input
                type="number"
                step="0.5"
                min={1}
                max={8}
                value={workHours}
                onChange={(e) => setWorkHours(Number(e.target.value))}
                className="w-full px-3 py-2 bg-canvas rounded-xl border border-surface-border font-mono font-bold text-coffee"
              />
            </div>

            <div className="space-y-1">
              <label className="block font-bold text-coffee">
                Meta em Dia de Folga (horas/dia):
              </label>
              <input
                type="number"
                step="0.5"
                min={2}
                max={12}
                value={offHours}
                onChange={(e) => setOffHours(Number(e.target.value))}
                className="w-full px-3 py-2 bg-canvas rounded-xl border border-surface-border font-mono font-bold text-coffee"
              />
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              className="btn-tactile px-5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5" />
              Salvar Parâmetros
            </button>
          </div>
        </form>
      </div>

      {/* =========================================================================
          ZONA DE PERIGO / RESET
          ========================================================================= */}
      <div className="bg-red-50/50 rounded-2xl p-5 border border-red-200/80 shadow-xs space-y-3">
        <h3 className="text-xs font-bold text-red-900 uppercase tracking-wider">
          Zona de Perigo
        </h3>
        <p className="text-xs text-red-700">
          Caso queira resetar todos os dados para o seed padrão oficial (26 dias, tarefas iniciais e histórico base):
        </p>
        <button
          onClick={() => {
            if (confirm('Tem certeza que deseja restaurar os dados para o padrão inicial?')) {
              onResetData();
            }
          }}
          className="btn-secondary-tactile px-4 py-2 rounded-xl text-xs font-bold text-red-800 border-red-300 hover:border-red-500 flex items-center gap-1.5 bg-white"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Restaurar Dados Originais
        </button>
      </div>
    </div>
  );
}

