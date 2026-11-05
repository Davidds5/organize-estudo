'use client';

import React, { useState, useEffect } from 'react';
import { AppState, StudyTask, StudyDayRecord, TaskStatus, StudySettings } from '@/types';
import {
  loadAppState,
  saveAppState,
  calculateStats,
  isBackupWarningNeeded,
  INITIAL_STATE,
  getTodayDateString,
} from '@/lib/storage';
import { Navbar, TabType } from '@/components/Navbar';
import { PlacarCard } from '@/components/PlacarCard';
import { MetaDiaCard } from '@/components/MetaDiaCard';
import { TrilhaEstudos } from '@/components/TrilhaEstudos';
import { TimerBlocos } from '@/components/TimerBlocos';
import { HistoricoDiario } from '@/components/HistoricoDiario';
import { Configuracoes } from '@/components/Configuracoes';
import { ModalRegistroDia } from '@/components/ModalRegistroDia';

export default function HomePage() {
  const [mounted, setMounted] = useState(false);
  const [state, setState] = useState<AppState>(INITIAL_STATE);
  const [currentTab, setCurrentTab] = useState<TabType>('dashboard');
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);

  // Inicialização no cliente para evitar erros de hidratação
  useEffect(() => {
    const loaded = loadAppState();
    setState(loaded);
    setMounted(true);
  }, []);

  // Salvar no localStorage sempre que o estado mudar (após mounted)
  useEffect(() => {
    if (mounted) {
      saveAppState(state);
    }
  }, [state, mounted]);

  // Se ainda não montou, exibe placeholder limpo para SSR
  if (!mounted) {
    return (
      <div className="min-h-screen bg-canvas flex items-center justify-center">
        <div className="w-8 h-8 border-3 border-terracotta border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  // Estatísticas calculadas
  const stats = calculateStats(state);
  const isBackupWarning = isBackupWarningNeeded(state.settings.lastBackupDate);

  // Achar o próximo tópico prioritário (primeiro em andamento ou primeiro pendente)
  const priorityTask =
    state.tasks.find((t) => t.status === 'in_progress') ||
    state.tasks.find((t) => t.status === 'pending');
  const priorityTopicTitle = priorityTask
    ? `${priorityTask.title}`
    : 'Todas as tarefas do módulo concluídas!';

  // Handlers
  const handleToggleTaskStatus = (taskId: string, newStatus: TaskStatus) => {
    setState((prev) => {
      const updatedTasks = prev.tasks.map((task) =>
        task.id === taskId
          ? {
              ...task,
              status: newStatus,
              completedAt: newStatus === 'completed' ? new Date().toISOString() : undefined,
            }
          : task
      );
      return { ...prev, tasks: updatedTasks };
    });
  };

  const handleAddTask = (taskData: Omit<StudyTask, 'id'>) => {
    const newTask: StudyTask = {
      ...taskData,
      id: `task-${Date.now()}`,
    };
    setState((prev) => ({
      ...prev,
      tasks: [newTask, ...prev.tasks],
    }));
  };

  const handleSaveDayRecord = (recordData: Omit<StudyDayRecord, 'id'>) => {
    const newRecord: StudyDayRecord = {
      ...recordData,
      id: `record-${Date.now()}`,
    };

    setState((prev) => ({
      ...prev,
      history: [newRecord, ...prev.history],
    }));
  };

  const handleUpdateQuickSummary = (summary: string) => {
    setState((prev) => ({
      ...prev,
      quickSummary: summary,
    }));
  };

  const handleUpdateSettings = (newSettings: StudySettings) => {
    setState((prev) => ({
      ...prev,
      settings: newSettings,
    }));
  };

  const handleImportState = (importedState: AppState) => {
    setState(importedState);
    saveAppState(importedState);
  };

  const handleResetData = () => {
    setState(INITIAL_STATE);
    saveAppState(INITIAL_STATE);
  };

  const handleExportBackup = () => {
    const updatedState: AppState = {
      ...state,
      settings: {
        ...state.settings,
        lastBackupDate: new Date().toISOString(),
      },
    };
    setState(updatedState);
    saveAppState(updatedState);

    const jsonString = `data:text/json;charset=utf-8,${encodeURIComponent(
      JSON.stringify(updatedState, null, 2)
    )}`;
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', jsonString);
    downloadAnchor.setAttribute(
      'download',
      `organize-estudo-backup-${getTodayDateString()}.json`
    );
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  // Quando o bloco de 30m é concluído no Timer
  const handleBlockCompleted = (minutesStudied: number, label: string) => {
    const hours = Number((minutesStudied / 60).toFixed(1));
    const todayStr = getTodayDateString();

    const newRecord: StudyDayRecord = {
      id: `timer-block-${Date.now()}`,
      date: todayStr,
      hours,
      topics: [label, priorityTask?.title || 'Estudo em Bloco Pomodoro'],
      notes: `Sessão de bloco pomodoro concluída no timer (+${minutesStudied} min).`,
      dayType: 'trabalho',
      rating: 9,
    };

    setState((prev) => ({
      ...prev,
      history: [newRecord, ...prev.history],
    }));
  };

  return (
    <div className="min-h-screen bg-canvas pb-28 md:pb-12 text-coffee selection:bg-terracotta/20 selection:text-terracotta">
      {/* Top Navbar */}
      <Navbar
        currentTab={currentTab}
        onSelectTab={setCurrentTab}
        onOpenRegisterModal={() => setIsRegisterModalOpen(true)}
        totalDays={state.settings.totalTargetDays}
        completedDays={stats.totalCompletedDays}
        todayHours={stats.todayHoursLogged}
      />

      {/* Conteúdo Principal */}
      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        {/* ABA 1: DASHBOARD */}
        {currentTab === 'dashboard' && (
          <div className="space-y-6">
            {/* Placar dos 180 Dias */}
            <PlacarCard
              totalTargetDays={state.settings.totalTargetDays}
              completedDays={stats.totalCompletedDays}
              remainingDays={stats.remainingDays}
              progressPercent={stats.progressPercent}
              currentMilestone="Mês 2: Docker & CI/CD + JS Avançado (Prototypes Aula 91)"
              isBackupWarning={isBackupWarning}
              onExportBackup={handleExportBackup}
            />

            {/* Meta do Dia & Horas */}
            <MetaDiaCard
              todayHours={stats.todayHoursLogged}
              workTargetHours={state.settings.dailyWorkTargetHours}
              offTargetHours={state.settings.dailyOffTargetHours}
              totalAccumulatedHours={stats.totalHoursLogged}
              priorityTopic={priorityTopicTitle}
              onOpenRegisterModal={() => setIsRegisterModalOpen(true)}
              onNavigateToTrilha={() => setCurrentTab('trilha')}
            />

            {/* Acesso Rápido às outras áreas */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div
                onClick={() => setCurrentTab('timer')}
                className="interactive-card bg-card p-5 rounded-2xl border border-surface-border shadow-xs cursor-pointer flex items-center justify-between"
              >
                <div>
                  <span className="text-[10px] font-mono font-bold text-terracotta uppercase">
                    Metodologia 30 min
                  </span>
                  <h3 className="text-base font-bold text-coffee mt-0.5">
                    Cronômetro em Blocos
                  </h3>
                  <p className="text-xs text-coffee-muted mt-1">
                    Vídeo (10m) ➔ Fundamento (5m) ➔ Código (10m) ➔ Desafio (5m)
                  </p>
                </div>
                <div className="w-10 h-10 rounded-xl bg-canvas flex items-center justify-center text-terracotta flex-shrink-0">
                  ⏱️
                </div>
              </div>

              <div
                onClick={() => setCurrentTab('historico')}
                className="interactive-card bg-card p-5 rounded-2xl border border-surface-border shadow-xs cursor-pointer flex items-center justify-between"
              >
                <div>
                  <span className="text-[10px] font-mono font-bold text-[#A25265] uppercase">
                    Caderno & Diário
                  </span>
                  <h3 className="text-base font-bold text-coffee mt-0.5">
                    Ver Histórico de Registros
                  </h3>
                  <p className="text-xs text-coffee-muted mt-1">
                    {stats.loggedDaysCount} registros de estudo e resumos salvos.
                  </p>
                </div>
                <div className="w-10 h-10 rounded-xl bg-canvas flex items-center justify-center text-[#A25265] flex-shrink-0">
                  📝
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ABA 2: TRILHA 6 MESES */}
        {currentTab === 'trilha' && (
          <TrilhaEstudos
            tasks={state.tasks}
            onToggleStatus={handleToggleTaskStatus}
            onAddTask={handleAddTask}
          />
        )}

        {/* ABA 3: TIMER EM BLOCOS */}
        {currentTab === 'timer' && (
          <TimerBlocos onBlockCompleted={handleBlockCompleted} />
        )}

        {/* ABA 4: HISTÓRICO & DIÁRIO */}
        {currentTab === 'historico' && (
          <HistoricoDiario
            history={state.history}
            quickSummary={state.quickSummary}
            onUpdateQuickSummary={handleUpdateQuickSummary}
          />
        )}

        {/* ABA 5: CONFIGURAÇÕES & BACKUP */}
        {currentTab === 'config' && (
          <Configuracoes
            appState={state}
            onUpdateSettings={handleUpdateSettings}
            onImportState={handleImportState}
            onResetData={handleResetData}
            isBackupWarning={isBackupWarning}
            onExportBackup={handleExportBackup}
          />
        )}
      </main>

      {/* Modal para Registrar Estudo do Dia */}
      <ModalRegistroDia
        isOpen={isRegisterModalOpen}
        onClose={() => setIsRegisterModalOpen(false)}
        onSaveRecord={handleSaveDayRecord}
        tasks={state.tasks}
      />
    </div>
  );
}

