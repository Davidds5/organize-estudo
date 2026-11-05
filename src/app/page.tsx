'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  AppState,
  StudyTask,
  StudyDayRecord,
  TaskStatus,
  StudySettings,
  MonthModule,
  ToastItem,
} from '@/types';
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
import { ToastUndo } from '@/components/ToastUndo';

export default function HomePage() {
  const [mounted, setMounted] = useState(false);
  const [state, setState] = useState<AppState>(INITIAL_STATE);
  const [currentTab, setCurrentTab] = useState<TabType>('dashboard');
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);

  // Sistema de Toast com Desfazer
  const [toast, setToast] = useState<ToastItem | null>(null);
  const lastDeletedItemRef = useRef<{ type: 'history' | 'task'; data: any } | null>(null);

  // Inicialização no cliente para evitar erros de hidratação
  useEffect(() => {
    const loaded = loadAppState();
    setState(loaded);
    setMounted(true);
  }, []);

  // Salvar no localStorage sempre que o estado mudar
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

  // Próximo tópico prioritário
  const priorityTask =
    state.tasks.find((t) => t.status === 'in_progress') ||
    state.tasks.find((t) => t.status === 'pending');
  const priorityTopicTitle = priorityTask
    ? `${priorityTask.title}`
    : 'Todas as tarefas do módulo concluídas!';

  // =========================================================================
  // HANDLERS DE HISTÓRICO (CRUD COMPLETO)
  // =========================================================================
  const handleSaveDayRecord = (recordData: Omit<StudyDayRecord, 'id'>) => {
    const newRecord: StudyDayRecord = {
      ...recordData,
      id: `record-${Date.now()}`,
    };

    // Se houver aula vinculada, incrementa as horas gastas nela
    let updatedTasks = state.tasks;
    if (recordData.taskId) {
      updatedTasks = state.tasks.map((t) =>
        t.id === recordData.taskId
          ? { ...t, spentHours: Number(((t.spentHours || 0) + recordData.hours).toFixed(1)) }
          : t
      );
    }

    setState((prev) => ({
      ...prev,
      tasks: updatedTasks,
      history: [newRecord, ...prev.history],
    }));
  };

  const handleEditRecord = (updatedRecord: StudyDayRecord) => {
    setState((prev) => ({
      ...prev,
      history: prev.history.map((r) => (r.id === updatedRecord.id ? updatedRecord : r)),
    }));
  };

  const handleDeleteRecord = (id: string) => {
    const itemToDelete = state.history.find((r) => r.id === id);
    if (!itemToDelete) return;

    lastDeletedItemRef.current = { type: 'history', data: itemToDelete };

    setState((prev) => ({
      ...prev,
      history: prev.history.filter((r) => r.id !== id),
    }));

    setToast({
      id: `toast-${Date.now()}`,
      message: `Registro de ${itemToDelete.hours}h excluído.`,
      actionLabel: 'Desfazer',
      onAction: () => {
        if (lastDeletedItemRef.current?.type === 'history') {
          const restored = lastDeletedItemRef.current.data;
          setState((prev) => ({
            ...prev,
            history: [restored, ...prev.history],
          }));
          lastDeletedItemRef.current = null;
        }
      },
    });
  };

  // =========================================================================
  // HANDLERS DE TRILHA & AULAS (CRUD COMPLETO, REORDENAÇÃO, SUBTAREFAS)
  // =========================================================================
  const handleToggleTaskStatus = (taskId: string, newStatus: TaskStatus) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((task) =>
        task.id === taskId
          ? {
              ...task,
              status: newStatus,
              completedAt: newStatus === 'completed' ? new Date().toISOString() : undefined,
            }
          : task
      ),
    }));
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

  const handleEditTask = (updatedTask: StudyTask) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === updatedTask.id ? updatedTask : t)),
    }));
  };

  const handleDeleteTask = (taskId: string) => {
    const itemToDelete = state.tasks.find((t) => t.id === taskId);
    if (!itemToDelete) return;

    lastDeletedItemRef.current = { type: 'task', data: itemToDelete };

    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== taskId),
    }));

    setToast({
      id: `toast-${Date.now()}`,
      message: `Aula "${itemToDelete.title}" excluída.`,
      actionLabel: 'Desfazer',
      onAction: () => {
        if (lastDeletedItemRef.current?.type === 'task') {
          const restored = lastDeletedItemRef.current.data;
          setState((prev) => ({
            ...prev,
            tasks: [...prev.tasks, restored],
          }));
          lastDeletedItemRef.current = null;
        }
      },
    });
  };

  const handleReorderTask = (taskId: string, direction: 'up' | 'down') => {
    const targetTask = state.tasks.find((t) => t.id === taskId);
    if (!targetTask) return;

    // Pega todas as tarefas do mesmo mês ordenadas
    const monthTasks = state.tasks
      .filter((t) => t.month === targetTask.month)
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

    const index = monthTasks.findIndex((t) => t.id === taskId);
    if (index < 0) return;

    const swapIndex = direction === 'up' ? index - 1 : index + 1;
    if (swapIndex < 0 || swapIndex >= monthTasks.length) return;

    const otherTask = monthTasks[swapIndex];
    const targetOrder = targetTask.order ?? index + 1;
    const otherOrder = otherTask.order ?? swapIndex + 1;

    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => {
        if (t.id === targetTask.id) return { ...t, order: otherOrder };
        if (t.id === otherTask.id) return { ...t, order: targetOrder };
        return t;
      }),
    }));
  };

  const handleToggleSubtask = (taskId: string, subtaskId: string) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => {
        if (t.id !== taskId) return t;
        const subtasks = (t.subtasks || []).map((s) =>
          s.id === subtaskId ? { ...s, completed: !s.completed } : s
        );
        return { ...t, subtasks };
      }),
    }));
  };

  const handleEditMonth = (updatedMonth: MonthModule) => {
    setState((prev) => ({
      ...prev,
      months: prev.months.map((m) => (m.month === updatedMonth.month ? updatedMonth : m)),
    }));
  };

  // =========================================================================
  // HANDLERS DO TIMER
  // =========================================================================
  const handleBlockCompleted = (
    minutesStudied: number,
    label: string,
    taskId?: string,
    taskTitle?: string
  ) => {
    const hours = Number((minutesStudied / 60).toFixed(1));
    const todayStr = getTodayDateString();

    const newRecord: StudyDayRecord = {
      id: `timer-block-${Date.now()}`,
      date: todayStr,
      hours,
      topics: [label, taskTitle || priorityTask?.title || 'Estudo Pomodoro'],
      notes: `Sessão de bloco concluída no timer (+${minutesStudied} min).`,
      dayType: 'trabalho',
      rating: 9,
      taskId: taskId || priorityTask?.id,
      taskTitle: taskTitle || priorityTask?.title,
    };

    let updatedTasks = state.tasks;
    if (taskId) {
      updatedTasks = state.tasks.map((t) =>
        t.id === taskId
          ? { ...t, spentHours: Number(((t.spentHours || 0) + hours).toFixed(1)) }
          : t
      );
    }

    setState((prev) => ({
      ...prev,
      tasks: updatedTasks,
      history: [newRecord, ...prev.history],
    }));
  };

  const handleUpdateTimerConfig = (minutes: number[]) => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        timerStepMinutes: minutes,
      },
    }));
  };

  // =========================================================================
  // HANDLERS DE RESUMO, CONFIGURAÇÕES E BACKUP
  // =========================================================================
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

  // Marco Atual Dinâmico do Mês Atual
  const currentMonthData =
    state.months.find((m) => m.month === state.settings.currentMonth) || state.months[1];

  const timerStepMinutes = state.settings.timerStepMinutes || [10, 5, 10, 5];
  const timerStructureText = `${timerStepMinutes[0]}m / ${timerStepMinutes[1]}m / ${timerStepMinutes[2]}m / ${timerStepMinutes[3]}m`;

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
            {/* Placar dos 180 Dias + Gráfico dos 7 Dias + Projeção */}
            <PlacarCard
              totalTargetDays={state.settings.totalTargetDays}
              completedDays={stats.totalCompletedDays}
              remainingDays={stats.remainingDays}
              progressPercent={stats.progressPercent}
              currentMilestone={`${currentMonthData.title} • ${currentMonthData.milestone}`}
              isBackupWarning={isBackupWarning}
              onExportBackup={handleExportBackup}
              last7Days={stats.last7Days}
              currentStreak={stats.currentStreak}
              maxStreak={stats.maxStreak}
              avgHoursPerStudyDay={stats.avgHoursPerStudyDay}
              projectedDateStr={stats.projectedDateStr}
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

            {/* Acesso Rápido às outras áreas (com valores reais de timer) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div
                onClick={() => setCurrentTab('timer')}
                className="interactive-card bg-card p-5 rounded-2xl border border-surface-border shadow-xs cursor-pointer flex items-center justify-between"
              >
                <div>
                  <span className="text-[10px] font-mono font-bold text-terracotta uppercase">
                    Pomodoro ({timerStructureText})
                  </span>
                  <h3 className="text-base font-bold text-coffee mt-0.5">
                    Cronômetro em Blocos
                  </h3>
                  <p className="text-xs text-coffee-muted mt-1">
                    Vídeo ({timerStepMinutes[0]}m) ➔ Java ({timerStepMinutes[1]}m) ➔ Código ({timerStepMinutes[2]}m) ➔ Desafio ({timerStepMinutes[3]}m)
                  </p>
                </div>
                <div className="w-10 h-10 rounded-xl bg-canvas flex items-center justify-center text-terracotta flex-shrink-0 text-xl">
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
                    Histórico & Registros
                  </h3>
                  <p className="text-xs text-coffee-muted mt-1">
                    {stats.distinctDaysLogged} dias distintos com estudo • {state.history.length} sessões registradas.
                  </p>
                </div>
                <div className="w-10 h-10 rounded-xl bg-canvas flex items-center justify-center text-[#A25265] flex-shrink-0 text-xl">
                  📝
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ABA 2: TRILHA 6 MESES (CRUD, REORDENAÇÃO, SUBTAREFAS, EDIÇÃO DO MÊS) */}
        {currentTab === 'trilha' && (
          <TrilhaEstudos
            tasks={state.tasks}
            months={state.months}
            onToggleStatus={handleToggleTaskStatus}
            onAddTask={handleAddTask}
            onEditTask={handleEditTask}
            onDeleteTask={handleDeleteTask}
            onReorderTask={handleReorderTask}
            onToggleSubtask={handleToggleSubtask}
            onEditMonth={handleEditMonth}
          />
        )}

        {/* ABA 3: TIMER EM BLOCOS COM VÍNCULO DE AULA */}
        {currentTab === 'timer' && (
          <TimerBlocos
            tasks={state.tasks}
            initialMinutes={state.settings.timerStepMinutes}
            onBlockCompleted={handleBlockCompleted}
            onUpdateTimerConfig={handleUpdateTimerConfig}
          />
        )}

        {/* ABA 4: HISTÓRICO & DIÁRIO (CRUD, FILTROS, VÍNCULO DE AULA) */}
        {currentTab === 'historico' && (
          <HistoricoDiario
            history={state.history}
            tasks={state.tasks}
            quickSummary={state.quickSummary}
            onUpdateQuickSummary={handleUpdateQuickSummary}
            onEditRecord={handleEditRecord}
            onDeleteRecord={handleDeleteRecord}
            avgHoursPerSession={stats.avgHoursPerSession}
            avgHoursPerStudyDay={stats.avgHoursPerStudyDay}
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

      {/* Toast com Função Desfazer (5 segundos) */}
      <ToastUndo toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
