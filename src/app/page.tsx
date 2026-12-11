'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import {
  AppState,
  StudyTask,
  StudyDayRecord,
  TaskStatus,
  StudySettings,
  MonthModule,
  ToastItem,
  PomodoroConfig,
  AuthUser,
  PlanItem,
  PlanItemPriority,
  PlanItemStatus,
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
import { InicioDashboard } from '@/components/InicioDashboard';
import { TrilhaEstudos } from '@/components/TrilhaEstudos';
import { TimerPomodoro } from '@/components/TimerPomodoro';
import { GraficosEstudo } from '@/components/GraficosEstudo';
import { AgendaView } from '@/components/AgendaView';
import { ModalAdicionarItemPlano } from '@/components/ModalAdicionarItemPlano';
import { Configuracoes } from '@/components/Configuracoes';
import { ModalRegistroDia } from '@/components/ModalRegistroDia';
import { ModalCompartilharProgresso } from '@/components/ModalCompartilharProgresso';
import { OnboardingModal } from '@/components/OnboardingModal';
import { ToastUndo } from '@/components/ToastUndo';
import { PageSkeleton } from '@/components/PageSkeleton';
import { Sparkles, CloudCheck, Plus } from 'lucide-react';
import { triggerHaptic } from '@/utils/haptics';
import { syncQueue } from '@/lib/sync-queue';
import { mergeTasksSafely, mergeMonthsSafely, getTaskTemplateKey } from '@/lib/merge-tasks';
import { cleanupModoFocoClass } from '@/components/ModoFocoFullscreen';
import { DEMO_READ_ONLY_MESSAGE } from '@/lib/demo-session';

export default function HomePage() {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const isDataLoadedRef = useRef(false);
  const [user, setUser] = useState<AuthUser | null>(null);
  const canUseLocalStorage = user !== null && !user.isDemo;
  const [demoLogoutPending, setDemoLogoutPending] = useState(false);
  const [state, setState] = useState<AppState>(INITIAL_STATE);
  const [currentTab, setCurrentTab] = useState<TabType>('dashboard');
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [selectedTaskIdForPomodoro, setSelectedTaskIdForPomodoro] = useState<string | undefined>(undefined);
  const [planItems, setPlanItems] = useState<PlanItem[]>([]);
  const [isAddPlanModalOpen, setIsAddPlanModalOpen] = useState(false);
  const [isTutorialOpen, setIsTutorialOpen] = useState(false);

  // Estado da Barra Lateral (Desktop >= 1024px) com persistência em localStorage
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  useEffect(() => {
    if (!canUseLocalStorage) return;
    try {
      const saved = localStorage.getItem('sidebar_collapsed');
      if (saved !== null) {
        setIsSidebarCollapsed(saved === 'true');
      }
    } catch {
      // Ignora erro em modo restrito
    }
  }, [canUseLocalStorage]);

  const handleToggleSidebar = (collapsed: boolean) => {
    setIsSidebarCollapsed(collapsed);
    if (!canUseLocalStorage) return;
    try {
      localStorage.setItem('sidebar_collapsed', String(collapsed));
    } catch {
      // Ignora erro
    }
  };

  // Badges de Status Reativos: Timer rodando & Tarefas atrasadas
  const [hasActiveTimer, setHasActiveTimer] = useState(false);
  useEffect(() => {
    if (!canUseLocalStorage) return;
    const checkTimer = () => {
      try {
        const raw = localStorage.getItem('organize_estudo_pomodoro_timer_v2');
        if (raw) {
          const parsed = JSON.parse(raw);
          setHasActiveTimer(parsed.status === 'running');
        } else {
          setHasActiveTimer(false);
        }
      } catch {
        setHasActiveTimer(false);
      }
    };
    checkTimer();
    const interval = setInterval(checkTimer, 1000);
    window.addEventListener('storage', checkTimer);
    return () => {
      clearInterval(interval);
      window.removeEventListener('storage', checkTimer);
    };
  }, [canUseLocalStorage]);

  const hasOverdueTasks = useMemo(() => {
    const today = getTodayDateString();
    return planItems.some(
      (i) => i.date < today && i.status !== 'concluido' && i.status !== 'pulado'
    );
  }, [planItems]);

  // Abertura automática do onboarding na primeira visita
  useEffect(() => {
    if (canUseLocalStorage) {
      const seen = localStorage.getItem('oe_tutorial_seen');
      if (!seen) {
        setIsTutorialOpen(true);
        localStorage.setItem('oe_tutorial_seen', 'true');
      }
    }
  }, [canUseLocalStorage]);

  // Banner de Migração Local
  const [showMigrationBanner, setShowMigrationBanner] = useState(false);
  const [migrationLoading, setMigrationLoading] = useState(false);
  const [migrationSummary, setMigrationSummary] = useState<string | null>(null);

  // Sistema de Toast com Desfazer
  const [toast, setToast] = useState<ToastItem | null>(null);
  const lastDeletedItemRef = useRef<{ type: 'history' | 'task' | 'month' | 'plan'; data: any } | null>(null);

  // Fallback de segurança: remove classe do Modo Foco ao montar o app
  useEffect(() => {
    cleanupModoFocoClass();
  }, []);

  // =========================================================================
  // CARREGAMENTO INICIAL: AUTH & DADOS DO BANCO + LOCAL
  // =========================================================================
  useEffect(() => {
    let isMounted = true;

    let loadingData = false;
    let loadedDemo: boolean | undefined;
    async function loadData(refresh = false) {
      if (loadingData) return;
      loadingData = true;
      try {
        // Identifica a sessão antes de acessar dados locais ou ativar a fila.
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 4000);

        const userRes = await fetch('/api/auth/me', { cache: 'no-store', signal: controller.signal }).catch(() => null);
        clearTimeout(timeoutId);
        if (!isMounted) return;

        if (userRes && userRes.status === 503) {
          // Servidor com erro de banco temporário: PRESERVA dados locais, NÃO desloga
          console.warn("Servidor temporariamente indisponível (503). Preservando estado local.");
          return;
        }

        if (userRes && userRes.status === 401) {
          window.location.href = '/login';
          return;
        }

        if (!userRes) {
          // Falha de rede ou timeout: PRESERVA dados locais, NÃO expulsa o usuário
          console.warn("Falha de rede ao consultar /api/auth/me. Preservando estado local.");
          return;
        }

        const userData = await userRes.json();
        const currentUser: AuthUser = userData.user;
        if (!currentUser) {
          window.location.href = '/login';
          return;
        }

        const demo = currentUser.isDemo === true;
        if (loadedDemo !== undefined && loadedDemo !== demo) {
          window.location.reload();
          return;
        }
        loadedDemo = demo;
        syncQueue.setDemoMode(demo);
        setUser(currentUser);

        if (!demo && refresh && syncQueue.hasPending() && !(await syncQueue.processQueue())) {
          console.warn("syncQueue não pôde ser descarregada. Mantendo estado local intacto.");
          return;
        }
        const localState = demo ? null : loadAppState();
        if (localState && !isDataLoadedRef.current) setState(localState);

        // 3. Busca registros, tarefas, meses, preferências e plano de estudos do usuário do banco de dados sem cache agressivo
        const [recordsRes, tasksRes, monthsRes, prefsRes, planRes] = await Promise.all([
          fetch('/api/study/records', { cache: 'no-store' }).catch(() => null),
          fetch('/api/study/tasks', { cache: 'no-store' }).catch(() => null),
          fetch('/api/study/months', { cache: 'no-store' }).catch(() => null),
          fetch('/api/user/preferences', { cache: 'no-store' }).catch(() => null),
          fetch('/api/study/plan', { cache: 'no-store' }).catch(() => null),
        ]);

        const recordsData = recordsRes && recordsRes.ok ? await recordsRes.json() : null;
        const tasksData = tasksRes && tasksRes.ok ? await tasksRes.json() : null;
        const monthsData = monthsRes && monthsRes.ok ? await monthsRes.json() : null;
        const prefsData = prefsRes && prefsRes.ok ? await prefsRes.json() : null;
        const planData = planRes && planRes.ok ? await planRes.json() : null;

        if (isMounted) {
          if (demo) {
            if (
              recordsData?.isDemo !== true || tasksData?.isDemo !== true ||
              monthsData?.isDemo !== true || prefsData?.isDemo !== true ||
              planData?.isDemo !== true
            ) return;

            setState({
              version: INITIAL_STATE.version,
              history: recordsData.records,
              tasks: tasksData.tasks,
              months: monthsData.months,
              settings: prefsData.preference.settings,
              quickSummary: prefsData.preference.focusNotes,
              leaderboard: [],
            });
            setPlanItems(planData.planItems);
            isDataLoadedRef.current = true;
            return;
          }

          if (!localState || [recordsData, tasksData, monthsData, prefsData, planData].some((data) => data?.isDemo === true)) {
            return;
          }
          if (planData && Array.isArray(planData.planItems)) {
            setPlanItems(planData.planItems);
          }
          const hasServerTasks = Boolean(tasksData && Array.isArray(tasksData.tasks) && tasksData.tasks.length > 0);
          const hasLocalTasks = Boolean(localState.tasks && localState.tasks.length > 0);

          const serverDeletedKeys: string[] = Array.isArray(prefsData?.preference?.settings?.deletedTemplateKeys)
            ? prefsData.preference.settings.deletedTemplateKeys
            : [];
          const localDeletedKeys: string[] = Array.isArray(localState.deletedTemplateKeys)
            ? localState.deletedTemplateKeys
            : [];
          const combinedDeletedKeys = new Set([...serverDeletedKeys, ...localDeletedKeys]);

          const serverTasksMapped: StudyTask[] = hasServerTasks
            ? tasksData.tasks.map((t: any) => ({
              id: t.id,
              month: t.month,
              week: t.week,
              category: t.category,
              title: t.title,
              description: t.description || '',
              status: t.status,
              order: t.order,
              estimatedHours: t.estimatedHours,
              spentHours: t.spentHours,
              link: t.link || undefined,
              notes: t.notes || undefined,
              subtasks: t.subtasks || [],
              completedAt: t.completedAt ? new Date(t.completedAt).toISOString() : undefined,
              isCustom: t.isCustom,
            }))
            : [];

          // Regra soberana: a tela só mostra o que está salvo no banco
          // Templates não salvos NÃO são mesclados silenciosamente; aparecem como sugestões no Cronograma
          const finalTasks: StudyTask[] = hasServerTasks
            ? serverTasksMapped
            : mergeTasksSafely([], localState.tasks, combinedDeletedKeys);

          if (!hasServerTasks && hasLocalTasks) {
            // Servidor vazio mas aparelho tem tarefas locais: solicitar envio seguro
            setShowMigrationBanner(true);
          }

          const hasServerRecords = Boolean(recordsData && Array.isArray(recordsData.records) && recordsData.records.length > 0);
          const hasLocalRecords = Boolean(localState.history && localState.history.length > 0);

          const serverRecordsMapped: StudyDayRecord[] = hasServerRecords
            ? recordsData.records.map((r: any) => ({
              id: r.id,
              date: r.date,
              hours: r.hours,
              topics: r.topics || [],
              dayType: r.dayType,
              rating: r.rating,
              notes: r.notes || '',
              taskId: r.taskId,
              taskTitle: r.taskTitle,
            }))
            : [];

          const finalRecords: StudyDayRecord[] = [...serverRecordsMapped];
          if (hasLocalRecords) {
            for (const locRec of localState.history) {
              const exists = finalRecords.some(
                (r) =>
                  r.id === locRec.id ||
                  (r.date === locRec.date && r.hours === locRec.hours && r.taskId === locRec.taskId)
              );
              if (!exists) {
                finalRecords.push(locRec);
              }
            }
          }

          if (!hasServerRecords && hasLocalRecords) {
            setShowMigrationBanner(true);
          }

          const serverMonths: MonthModule[] = monthsData && Array.isArray(monthsData.months)
            ? monthsData.months.map((m: any) => ({
              month: m.month,
              title: m.title,
              subtitle: m.subtitle || '',
              weeks: m.weeks || '',
              focus: m.focus || '',
              milestone: m.milestone || '',
              userEdited: m.userEdited,
            }))
            : [];

          // Mescla protetiva de módulos: dados do banco têm prioridade absoluta.
          const finalMonths: MonthModule[] = mergeMonthsSafely(serverMonths, localState.months);

          const serverSettings = prefsData?.preference?.settings || {};
          const serverFocusNotes = prefsData?.preference?.focusNotes;

          setState((prev) => ({
            ...prev,
            history: finalRecords,
            tasks: finalTasks,
            months: finalMonths,
            quickSummary: serverFocusNotes !== undefined && serverFocusNotes !== null ? serverFocusNotes : prev.quickSummary,
            settings: {
              ...prev.settings,
              ...serverSettings,
              baseDays: currentUser.baseDays ?? prev.settings.baseDays ?? 0,
              seedCompletedDays: currentUser.baseDays ?? prev.settings.baseDays ?? 0,
              totalTargetDays: currentUser.targetDays || 180,
            },
          }));

          isDataLoadedRef.current = true;

          // Busca ranking real do banco sem cache
          fetch('/api/leaderboard', { cache: 'no-store' })
            .then((r) => r.json())
            .then((d) => {
              if (d.ok && Array.isArray(d.leaderboard) && isMounted) {
                setState((prev) => ({ ...prev, leaderboard: d.leaderboard }));
              }
            })
            .catch(() => { });

          // 4. Verifica se deve exibir banner para migrar dados locais
          const localMigrationKey = `migrated_to_${currentUser.id}`;
          const alreadyDismissedOrMigrated =
            currentUser.migratedAt || localStorage.getItem(localMigrationKey) === 'true';

          if (!alreadyDismissedOrMigrated && localState.history && localState.history.length > 0) {
            setShowMigrationBanner(true);
          }
        }
      } catch (err) {
        console.error('Erro ao carregar dados remotos:', err);
      } finally {
        loadingData = false;
        if (isMounted) setMounted(true);
      }
    }

    loadData();

    let lastVisibilitySyncTime = 0;

    // Sincroniza com segurança quando o usuário volta para a aba no celular/PC
    const handleVisibilityChange = async () => {
      if (document.visibilityState !== 'visible') return;

      // Se o aparelho estiver sem conexão de rede, não chama loadData() para manter estado local
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        return;
      }

      const now = Date.now();
      // 1. Limita a frequência: no mínimo 60s entre verificações de visibilidade
      if (now - lastVisibilitySyncTime < 60000) {
        return;
      }

      lastVisibilitySyncTime = Date.now();
      await loadData(true);
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      isMounted = false;
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [router]);

  // Salva backup local silencioso com blindagem estrita contra sobrescrita destrutiva
  useEffect(() => {
    if (mounted && canUseLocalStorage && isDataLoadedRef.current) {
      const currentLocal = loadAppState();
      if (state.tasks.length === 0 && currentLocal.tasks && currentLocal.tasks.length > 0) {
        return;
      }
      saveAppState(state);
    }
  }, [state, mounted, canUseLocalStorage]);

  const showDemoReadOnly = () => {
    if (!user?.isDemo) return false;
    setToast({ id: `toast-demo-${Date.now()}`, message: DEMO_READ_ONLY_MESSAGE, durationMs: 5000 });
    return true;
  };

  // =========================================================================
  // MIGRAÇÃO DE DADOS LOCAIS -> NUVEM (IDEMPOTENTE)
  // =========================================================================
  const handleMigrateLocalData = async () => {
    if (!canUseLocalStorage || !user) return;
    setMigrationLoading(true);

    try {
      const localState = loadAppState();
      const payload = {
        records: localState.history || [],
        tasks: localState.tasks || [],
        months: localState.months || [],
      };

      const res = await fetch('/api/user/migrate-local', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Falha ao migrar dados');
      }

      // Marca localmente para não exibir novamente
      localStorage.setItem(`migrated_to_${user.id}`, 'true');

      // Recarrega registros do banco
      const recordsRes = await fetch('/api/study/records');
      if (recordsRes.ok) {
        const recordsData = await recordsRes.json();
        const dbRecords: StudyDayRecord[] = recordsData.records.map((r: any) => ({
          id: r.id,
          date: r.date,
          hours: r.hours,
          topics: r.topics || [],
          dayType: r.dayType,
          rating: r.rating,
          notes: r.notes || '',
          taskId: r.taskId,
          taskTitle: r.taskTitle,
        }));
        setState((prev) => ({ ...prev, history: dbRecords }));
      }

      setMigrationSummary(
        `✅ Migração concluída com sucesso! ${data.summary.recordsImported} novos registros sincronizados (${data.summary.totalDistinctDays} dias distintos no total).`
      );

      setTimeout(() => {
        setShowMigrationBanner(false);
        setMigrationSummary(null);
      }, 5000);
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Erro ao sincronizar dados locais.');
    } finally {
      setMigrationLoading(false);
    }
  };

  const handleLogout = async () => {
    if (user?.isDemo) {
      await handleDemoLogout('/login');
      return;
    }
    if (syncQueue.hasPending()) {
      setToast({
        id: `toast-logout-${Date.now()}`,
        message: 'Aguarde: salvando alterações pendentes na nuvem antes de sair...',
        durationMs: 4000,
      });
      await syncQueue.flush();
    }

    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } finally {
      // Limpeza segura de dados locais após confirmação de logout no servidor
      try {
        if (canUseLocalStorage) {
          localStorage.removeItem('organize_estudo_data_v3');
          localStorage.removeItem('organize_estudo_pomodoro_prefs_v1');
        }
      } catch {
        // Ignora erro
      }
      window.location.href = '/login';
    }
  };

  const handleDemoLogout = async (destination: '/login' | '/cadastro') => {
    if (demoLogoutPending) return;
    setDemoLogoutPending(true);
    try {
      const res = await fetch('/api/auth/logout', { method: 'POST' });
      if (!res.ok) throw new Error('Falha ao sair da demonstração.');
      window.location.href = destination;
    } catch {
      setDemoLogoutPending(false);
      setToast({
        id: `toast-demo-logout-${Date.now()}`,
        message: 'Não foi possível sair da demonstração. Tente novamente.',
        durationMs: 5000,
      });
    }
  };

  const handleUpdateUser = async (updatedFields: Partial<AuthUser>) => {
    if (showDemoReadOnly()) return;
    const res = await fetch('/api/user/profile', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updatedFields),
    });
    if (res.ok) {
      const data = await res.json();
      setUser(data.user);
    }
  };

  if (!mounted) {
    return <PageSkeleton />;
  }

  if (!user || (user.isDemo && !isDataLoadedRef.current)) {
    return (
      <main className="min-h-screen bg-canvas px-4 py-16 text-center text-coffee">
        <h1 className="font-bold">Não foi possível carregar o painel.</h1>
        <button type="button" className="btn-tactile mt-4 px-4 py-2" onClick={() => window.location.reload()}>
          Tentar novamente
        </button>
      </main>
    );
  }

  const stats = calculateStats(state);
  const isBackupWarning = isBackupWarningNeeded(state.settings.lastBackupDate);

  // 1. Marco Atual e Próximo Foco vindos da MESMA fonte (primeira aula não concluída da trilha)
  const sortedTasks = [...state.tasks].sort(
    (a, b) => a.month - b.month || (a.order ?? 0) - (b.order ?? 0)
  );
  const firstUncompletedTask = sortedTasks.find((t) => t.status !== 'completed');
  const targetMonthNum = firstUncompletedTask
    ? firstUncompletedTask.month
    : (state.settings.currentMonth || 1);
  const targetMonthData =
    state.months.find((m) => m.month === targetMonthNum) ||
    state.months[0] || {
      month: targetMonthNum,
      title: `Mês ${targetMonthNum}`,
      milestone: 'Constância e evolução',
    };

  // Previne duplicação "Mês X: Mês X:" limpando prefixo se o título já contiver "Mês X:"
  const rawTitle = targetMonthData.title || `Mês ${targetMonthNum}`;
  const cleanTitle = rawTitle.replace(new RegExp(`^Mês\\s+${targetMonthNum}[:\\s-]*`, 'i'), '');
  const displayMonthTitle = `Mês ${targetMonthNum}: ${cleanTitle || rawTitle}`;

  const currentMilestoneText = firstUncompletedTask
    ? `${displayMonthTitle} • ${targetMonthData.milestone || firstUncompletedTask.title}`
    : 'Jornada Concluída! Todas as metas atingidas 🏆';

  const priorityTopicTitle = firstUncompletedTask
    ? `Mês ${firstUncompletedTask.month} • ${firstUncompletedTask.title}`
    : 'Todas as tarefas da trilha concluídas!';

  const priorityTask = firstUncompletedTask;

  // =========================================================================
  // HANDLERS DE HISTÓRICO COM PERSISTÊNCIA ONLINE & OTIMISTA
  // =========================================================================
  const handleSaveDayRecord = async (recordData: Omit<StudyDayRecord, 'id'>) => {
    if (showDemoReadOnly()) return;
    triggerHaptic(10);
    const tempId = `temp-${Date.now()}`;
    const newRecord: StudyDayRecord = {
      ...recordData,
      id: tempId,
    };

    // Atualização otimista imediata na UI
    let updatedTasks = state.tasks;
    if (recordData.taskId) {
      updatedTasks = state.tasks.map((t) =>
        t.id === recordData.taskId
          ? {
            ...t,
            spentHours: Number(((t.spentHours || 0) + recordData.hours).toFixed(2)),
            status: t.status === 'pending' ? 'in_progress' : t.status,
          }
          : t
      );
    }

    const updatedLeaderboard = state.leaderboard.map((u) =>
      u.isCurrentUser
        ? {
          ...u,
          hoursThisWeek: Number((u.hoursThisWeek + recordData.hours).toFixed(1)),
          hoursTotal: Number((u.hoursTotal + recordData.hours).toFixed(1)),
        }
        : u
    );

    setState((prev) => ({
      ...prev,
      tasks: updatedTasks,
      history: [newRecord, ...prev.history],
      leaderboard: updatedLeaderboard,
    }));

    const result = await syncQueue.execute('/api/study/records', 'POST', recordData, 'Salvar Registro');
    if (result.ok && result.data?.record) {
      setState((prev) => ({
        ...prev,
        history: prev.history.map((r) => (r.id === tempId ? { ...r, id: result.data.record.id } : r)),
      }));
    } else if (!result.ok) {
      setToast({
        id: `toast-err-${Date.now()}`,
        message: result.error || 'Atenção: falha ao sincronizar registro na nuvem.',
        durationMs: 5000,
      });
    }
  };

  const handleEditRecord = async (updatedRecord: StudyDayRecord) => {
    if (showDemoReadOnly()) return;
    setState((prev) => ({
      ...prev,
      history: prev.history.map((r) => (r.id === updatedRecord.id ? updatedRecord : r)),
    }));

    const result = await syncQueue.execute('/api/study/records', 'PUT', updatedRecord, 'Editar Registro');
    if (!result.ok) {
      setToast({
        id: `toast-err-${Date.now()}`,
        message: result.error || 'Erro ao sincronizar edição do registro.',
        durationMs: 5000,
      });
    }
  };

  const handleDeleteRecord = async (id: string) => {
    if (showDemoReadOnly()) return;
    const itemToDelete = state.history.find((r) => r.id === id);
    if (!itemToDelete) return;

    lastDeletedItemRef.current = { type: 'history', data: itemToDelete };

    setState((prev) => ({
      ...prev,
      history: prev.history.filter((r) => r.id !== id),
    }));

    // Se não começar com 'temp-', dispara exclusão no banco
    if (!id.startsWith('temp-')) {
      const result = await syncQueue.execute(`/api/study/records?id=${id}`, 'DELETE', undefined, 'Excluir Registro');
      if (!result.ok) {
        setToast({
          id: `toast-err-${Date.now()}`,
          message: result.error || 'Erro ao excluir registro no servidor.',
          durationMs: 5000,
        });
      }
    }

    setToast({
      id: `toast-${Date.now()}`,
      message: `Registro de ${itemToDelete.hours}h excluído.`,
      actionLabel: 'Desfazer',
      onAction: async () => {
        if (lastDeletedItemRef.current?.type === 'history') {
          const restored = lastDeletedItemRef.current.data;
          setState((prev) => ({
            ...prev,
            history: [restored, ...prev.history],
          }));

          // Restaura no banco
          await syncQueue.execute('/api/study/records', 'POST', {
            date: restored.date,
            hours: restored.hours,
            topics: restored.topics,
            dayType: restored.dayType,
            rating: restored.rating,
            notes: restored.notes,
            taskId: restored.taskId,
            taskTitle: restored.taskTitle,
          }, 'Restaurar Registro');
          lastDeletedItemRef.current = null;
        }
      },
    });
  };

  // =========================================================================
  // HANDLERS DE TRILHA & AULAS
  // =========================================================================
  const handleToggleTaskStatus = async (taskId: string, newStatus: TaskStatus) => {
    if (showDemoReadOnly()) return;
    const target = state.tasks.find((t) => t.id === taskId);
    if (!target) return;

    if (newStatus === 'completed') {
      triggerHaptic(10);
    }

    const updatedTask = {
      ...target,
      status: newStatus,
      completedAt: newStatus === 'completed' ? new Date().toISOString() : undefined,
    };

    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((task) => (task.id === taskId ? updatedTask : task)),
    }));

    const result = await syncQueue.execute(
      '/api/study/tasks',
      'PUT',
      { id: taskId, status: newStatus },
      `Atualizar Aula: ${target.title}`
    );

    if (result.ok && result.data?.task) {
      const persistedId = result.data.task.id;
      if (persistedId !== taskId) {
        setState((prev) => ({
          ...prev,
          tasks: prev.tasks.map((t) => (t.id === taskId ? { ...t, id: persistedId } : t)),
        }));
      }
    } else if (!result.ok) {
      setToast({
        id: `toast-err-${Date.now()}`,
        message: result.error || 'Erro ao atualizar aula no servidor.',
        actionLabel: 'Tentar de novo',
        onAction: () => handleToggleTaskStatus(taskId, newStatus),
        durationMs: 6000,
      });
    }
  };

  const handleBatchCompleteMonth = async (monthNumber: number, markCompleted: boolean) => {
    if (showDemoReadOnly()) return;
    const newStatus: TaskStatus = markCompleted ? 'completed' : 'pending';
    const nowIso = new Date().toISOString();

    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.month === monthNumber
          ? {
            ...t,
            status: newStatus,
            completedAt: markCompleted ? nowIso : undefined,
          }
          : t
      ),
    }));

    const result = await syncQueue.execute(
      '/api/study/tasks/batch',
      'PATCH',
      { month: monthNumber, status: newStatus },
      'Atualizar Aulas em Lote'
    );
    if (!result.ok) {
      setToast({
        id: `toast-err-${Date.now()}`,
        message: result.error || 'Erro ao atualizar aulas em lote no servidor.',
        durationMs: 5000,
      });
    }
  };

  const handleAddTask = async (taskData: Omit<StudyTask, 'id'>) => {
    if (showDemoReadOnly()) return;
    const tempId = `task-temp-${Date.now()}`;
    const newTask: StudyTask = {
      ...taskData,
      id: tempId,
    };
    setState((prev) => ({
      ...prev,
      tasks: [newTask, ...prev.tasks],
    }));

    const result = await syncQueue.execute('/api/study/tasks', 'POST', taskData, 'Criar Aula');
    if (result.ok && result.data?.task) {
      setState((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) => (t.id === tempId ? { ...t, id: result.data.task.id } : t)),
      }));
    } else if (!result.ok) {
      setToast({
        id: `toast-err-${Date.now()}`,
        message: result.error || 'Erro ao salvar nova aula na nuvem.',
        durationMs: 5000,
      });
    }
  };

  const handleEditTask = async (updatedTask: StudyTask) => {
    if (showDemoReadOnly()) return;
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === updatedTask.id ? updatedTask : t)),
    }));

    const result = await syncQueue.execute('/api/study/tasks', 'PUT', updatedTask, 'Editar Aula');
    if (result.ok && result.data?.task && result.data.task.id !== updatedTask.id) {
      setState((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) => (t.id === updatedTask.id ? { ...t, id: result.data.task.id } : t)),
      }));
    } else if (!result.ok) {
      setToast({
        id: `toast-err-${Date.now()}`,
        message: result.error || 'Erro ao salvar alteração da aula.',
        durationMs: 5000,
      });
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    if (showDemoReadOnly()) return;
    const itemToDelete = state.tasks.find((t) => t.id === taskId);
    if (!itemToDelete) return;

    lastDeletedItemRef.current = { type: 'task', data: itemToDelete };

    const tKey = getTaskTemplateKey(itemToDelete);
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== taskId),
      settings: tKey
        ? {
          ...prev.settings,
          deletedTemplateKeys: Array.from(new Set([...(prev.settings.deletedTemplateKeys || []), tKey])),
        }
        : prev.settings,
    }));

    if (!taskId.startsWith('task-temp-')) {
      const result = await syncQueue.execute(`/api/study/tasks?id=${taskId}`, 'DELETE', undefined, 'Excluir Aula');
      if (!result.ok) {
        setToast({
          id: `toast-err-${Date.now()}`,
          message: result.error || 'Erro ao excluir aula no servidor.',
          durationMs: 5000,
        });
      }
    }

    setToast({
      id: `toast-${Date.now()}`,
      message: `Aula "${itemToDelete.title}" excluída.`,
      actionLabel: 'Desfazer',
      onAction: async () => {
        if (lastDeletedItemRef.current?.type === 'task') {
          const restored = lastDeletedItemRef.current.data;
          setState((prev) => ({
            ...prev,
            tasks: [...prev.tasks, restored],
          }));

          await syncQueue.execute('/api/study/tasks', 'POST', restored, 'Restaurar Aula');
          lastDeletedItemRef.current = null;
        }
      },
    });
  };

  const handleReorderTask = async (taskId: string, direction: 'up' | 'down') => {
    if (showDemoReadOnly()) return;
    const targetTask = state.tasks.find((t) => t.id === taskId);
    if (!targetTask) return;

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

    const updatedTasks = state.tasks.map((t) => {
      if (t.id === targetTask.id) return { ...t, order: otherOrder };
      if (t.id === otherTask.id) return { ...t, order: targetOrder };
      return t;
    });

    setState((prev) => ({
      ...prev,
      tasks: updatedTasks,
    }));

    await syncQueue.execute(
      '/api/study/tasks/reorder',
      'POST',
      {
        items: [
          { id: targetTask.id, order: otherOrder },
          { id: otherTask.id, order: targetOrder },
        ],
      },
      'Reordenar Aulas'
    );
  };

  const handleToggleSubtask = async (taskId: string, subtaskId: string) => {
    if (showDemoReadOnly()) return;
    const target = state.tasks.find((t) => t.id === taskId);
    if (!target) return;

    const subtasks = (target.subtasks || []).map((s) =>
      s.id === subtaskId ? { ...s, completed: !s.completed } : s
    );

    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === taskId ? { ...t, subtasks } : t)),
    }));

    await syncQueue.execute(
      '/api/study/tasks',
      'PUT',
      { id: taskId, subtasks },
      'Atualizar Subtarefa'
    );
  };

  const handleEditMonth = async (updatedMonth: MonthModule) => {
    if (showDemoReadOnly()) return;
    setState((prev) => ({
      ...prev,
      months: prev.months.map((m) => (m.month === updatedMonth.month ? updatedMonth : m)),
    }));

    const result = await syncQueue.execute('/api/study/months', 'PUT', updatedMonth, 'Editar Módulo');
    if (!result.ok) {
      setToast({
        id: `toast-err-${Date.now()}`,
        message: result.error || 'Erro ao sincronizar módulo no servidor.',
        durationMs: 5000,
      });
    }
  };

  const handleAddMonth = async (newMonth: MonthModule) => {
    if (showDemoReadOnly()) return;
    setState((prev) => ({
      ...prev,
      months: [...prev.months, newMonth],
    }));

    const result = await syncQueue.execute('/api/study/months', 'PUT', newMonth, 'Adicionar Módulo');
    if (!result.ok) {
      setToast({
        id: `toast-err-${Date.now()}`,
        message: result.error || 'Erro ao salvar novo módulo no servidor.',
        durationMs: 5000,
      });
    }
  };

  const handleDeleteMonth = async (monthNumber: number, moveToMonth?: number) => {
    if (showDemoReadOnly()) return;
    const monthToDelete = state.months.find((m) => m.month === monthNumber);
    if (!monthToDelete) return;

    const tasksInMonth = state.tasks.filter((t) => t.month === monthNumber);

    lastDeletedItemRef.current = {
      type: 'month',
      data: {
        month: monthToDelete,
        tasks: tasksInMonth,
        moveToMonth,
      },
    };

    // Atualização otimista no estado
    setState((prev) => ({
      ...prev,
      months: prev.months.filter((m) => m.month !== monthNumber),
      tasks: moveToMonth
        ? prev.tasks.map((t) => (t.month === monthNumber ? { ...t, month: moveToMonth } : t))
        : prev.tasks.filter((t) => t.month !== monthNumber),
    }));

    // Chamada à API
    const result = await syncQueue.execute(
      '/api/study/months',
      'DELETE',
      {
        month: monthNumber,
        moveToMonth,
      },
      'Excluir Módulo'
    );

    if (!result.ok) {
      setToast({
        id: `toast-err-${Date.now()}`,
        message: result.error || 'Erro ao excluir módulo no servidor.',
        durationMs: 5000,
      });
    }

    // Toast de Desfazer por 8 segundos
    setToast({
      id: `toast-${Date.now()}`,
      message: `Módulo "${monthToDelete.title}" excluído.`,
      actionLabel: 'Desfazer',
      durationMs: 8000,
      onAction: async () => {
        if (lastDeletedItemRef.current?.type === 'month') {
          const { month: restoredMonth, tasks: restoredTasks, moveToMonth: prevMoveTo } =
            lastDeletedItemRef.current.data;

          setState((prev) => ({
            ...prev,
            months: [...prev.months, restoredMonth].sort((a, b) => a.month - b.month),
            tasks: prevMoveTo
              ? prev.tasks.map((t) =>
                restoredTasks.some((rt: any) => rt.id === t.id)
                  ? { ...t, month: restoredMonth.month }
                  : t
              )
              : [...prev.tasks, ...restoredTasks],
          }));

          try {
            await fetch('/api/study/months/restore', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                month: restoredMonth,
                tasks: prevMoveTo ? [] : restoredTasks,
              }),
            });
          } catch (err) {
            console.error('Erro ao desfazer exclusão do módulo:', err);
          }
          lastDeletedItemRef.current = null;
        }
      },
    });
  };

  const handleBatchTaskAction = async (
    taskIds: string[],
    action: 'delete' | 'move' | 'complete' | 'incomplete',
    targetMonth?: number
  ) => {
    if (showDemoReadOnly()) return;
    if (taskIds.length === 0) return;

    // Atualização otimista
    setState((prev) => {
      let updatedTasks = [...prev.tasks];
      if (action === 'delete') {
        updatedTasks = updatedTasks.filter((t) => !taskIds.includes(t.id));
      } else if (action === 'move' && targetMonth) {
        updatedTasks = updatedTasks.map((t) =>
          taskIds.includes(t.id) ? { ...t, month: targetMonth } : t
        );
      } else if (action === 'complete') {
        const nowIso = new Date().toISOString();
        updatedTasks = updatedTasks.map((t) =>
          taskIds.includes(t.id) ? { ...t, status: 'completed' as TaskStatus, completedAt: nowIso } : t
        );
      } else if (action === 'incomplete') {
        updatedTasks = updatedTasks.map((t) =>
          taskIds.includes(t.id) ? { ...t, status: 'pending' as TaskStatus, completedAt: undefined } : t
        );
      }
      return { ...prev, tasks: updatedTasks };
    });

    try {
      const res = await fetch('/api/study/tasks/batch-action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ taskIds, action, targetMonth }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Erro ao executar ação em lote');
      }

      const msg =
        action === 'delete'
          ? `${taskIds.length} aulas excluídas.`
          : action === 'move'
            ? `${taskIds.length} aulas movidas para o Módulo ${targetMonth}.`
            : action === 'complete'
              ? `${taskIds.length} aulas marcadas como concluídas.`
              : `${taskIds.length} aulas marcadas como pendentes.`;

      setToast({
        id: `toast-${Date.now()}`,
        message: msg,
        durationMs: 4000,
      });
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Erro ao processar ação em lote.');
    }
  };

  const handleResetCurriculum = async () => {
    if (showDemoReadOnly()) return;
    try {
      const res = await fetch('/api/study/reset-curriculum', {
        method: 'POST',
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Erro ao restaurar trilha');
      }

      setState((prev) => ({
        ...prev,
        months: data.months || [],
        tasks: data.tasks || [],
      }));

      setToast({
        id: `toast-${Date.now()}`,
        message: 'Trilha padrão de 6 meses restaurada com sucesso!',
        durationMs: 5000,
      });
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Erro ao restaurar trilha padrão.');
    }
  };

  // =========================================================================
  // HANDLERS DO POMODORO TRADICIONAL
  // =========================================================================
  const handlePomodoroSessionCompleted = (
    minutesStudied: number,
    label: string,
    taskId?: string,
    taskTitle?: string
  ) => {
    if (showDemoReadOnly()) return;
    const hours = Number((Math.floor((minutesStudied / 60) * 100) / 100).toFixed(2));
    const todayStr = getTodayDateString();

    handleSaveDayRecord({
      date: todayStr,
      hours,
      topics: [label, taskTitle || priorityTask?.title || 'Foco Pomodoro'],
      notes: `Bloco tradicional de ${minutesStudied} min concluído.`,
      dayType: 'trabalho',
      rating: 9,
      taskId: taskId || priorityTask?.id,
      taskTitle: taskTitle || priorityTask?.title,
      source: 'pomodoro',
    });

    // 2. Integração com PlanItem: se houver item do dia vinculado a esta aula ou com título correspondente,
    // soma os minutos reais no PlanItem sem duplicar horas
    const effectiveTaskId = taskId || priorityTask?.id;
    const matchingPlanItem = planItems.find(
      (p) =>
        p.date === todayStr &&
        ((effectiveTaskId && p.taskId === effectiveTaskId) ||
          (taskTitle && p.title.toLowerCase().includes(taskTitle.toLowerCase())))
    );

    if (matchingPlanItem) {
      const newDone = matchingPlanItem.doneMinutes + minutesStudied;
      const newStatus: PlanItemStatus =
        newDone >= matchingPlanItem.plannedMinutes
          ? 'concluido'
          : matchingPlanItem.status === 'pendente'
            ? 'em_andamento'
            : matchingPlanItem.status;

      setPlanItems((prev) =>
        prev.map((p) =>
          p.id === matchingPlanItem.id ? { ...p, doneMinutes: newDone, status: newStatus } : p
        )
      );

      syncQueue.execute(
        '/api/study/plan',
        'PATCH',
        { id: matchingPlanItem.id, doneMinutes: newDone, status: newStatus },
        `Progresso da meta: ${matchingPlanItem.title}`
      );
    }
  };

  // =========================================================================
  // HANDLERS DA AGENDA (PLAN_ITEMS)
  // =========================================================================
  const handleAddPlanItem = async (item: {
    title: string;
    date: string;
    taskId?: string | null;
    priority: PlanItemPriority;
    plannedMinutes: number;
  }) => {
    if (showDemoReadOnly()) return;
    try {
      const res = await fetch('/api/study/plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(item),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Erro ao agendar estudo');
      }

      const created: PlanItem = data.planItem;
      setPlanItems((prev) => [...prev, created]);

      setToast({
        id: `toast-plan-${Date.now()}`,
        message: `Meta "${item.title}" agendada!`,
        actionLabel: 'Desfazer',
        onAction: () => handleDeletePlanItem(created.id, false),
        durationMs: 5000,
      });
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Erro ao agendar meta');
    }
  };

  const handleTogglePlanItemStatus = (item: PlanItem) => {
    if (showDemoReadOnly()) return;
    const newStatus: PlanItemStatus = item.status === 'concluido' ? 'pendente' : 'concluido';
    setPlanItems((prev) =>
      prev.map((p) => (p.id === item.id ? { ...p, status: newStatus } : p))
    );
    syncQueue.execute(
      '/api/study/plan',
      'PATCH',
      { id: item.id, status: newStatus },
      `Status da meta: ${item.title}`
    );
  };

  const handleUpdatePlanItem = (id: string, updates: Partial<PlanItem>) => {
    if (showDemoReadOnly()) return;
    setPlanItems((prev) =>
      prev.map((p) => (p.id === id ? { ...p, ...updates } : p))
    );
    syncQueue.execute(
      '/api/study/plan',
      'PATCH',
      { id, ...updates },
      `Atualizar meta: ${updates.title || id}`
    );
  };

  const handleDeletePlanItem = (id: string, showToast = true) => {
    if (showDemoReadOnly()) return;
    const itemToDelete = planItems.find((p) => p.id === id);
    if (!itemToDelete) return;

    lastDeletedItemRef.current = { type: 'plan' as any, data: itemToDelete };
    setPlanItems((prev) => prev.filter((p) => p.id !== id));

    syncQueue.execute(
      `/api/study/plan?id=${id}`,
      'DELETE',
      null,
      `Excluir meta: ${itemToDelete.title}`
    );

    if (showToast) {
      setToast({
        id: `toast-del-plan-${Date.now()}`,
        message: `Meta "${itemToDelete.title}" removida.`,
        actionLabel: 'Desfazer',
        onAction: () => handleUndoDeletePlanItem(),
        durationMs: 5000,
      });
    }
  };

  const handleUndoDeletePlanItem = async () => {
    if (!lastDeletedItemRef.current || lastDeletedItemRef.current.type !== 'plan') return;
    const item = lastDeletedItemRef.current.data as PlanItem;
    try {
      const res = await fetch('/api/study/plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: item.title,
          date: item.date,
          taskId: item.taskId,
          priority: item.priority,
          plannedMinutes: item.plannedMinutes,
          doneMinutes: item.doneMinutes,
          status: item.status,
          order: item.order,
        }),
      });
      const data = await res.json();
      if (res.ok && data.planItem) {
        setPlanItems((prev) => [...prev, data.planItem]);
        setToast({
          id: `toast-undo-${Date.now()}`,
          message: `Meta "${item.title}" restaurada!`,
          durationMs: 3000,
        });
      }
    } catch {
      // Ignora erro suavemente
    }
    lastDeletedItemRef.current = null;
  };

  const handleReschedulePlanItem = (id: string, newDate: string) => {
    if (showDemoReadOnly()) return;
    setPlanItems((prev) =>
      prev.map((p) => (p.id === id ? { ...p, date: newDate } : p))
    );
    syncQueue.execute(
      '/api/study/plan',
      'PATCH',
      { id, date: newDate },
      'Reagendar meta'
    );
    setToast({
      id: `toast-reschedule-${Date.now()}`,
      message: 'Meta reagendada com sucesso!',
      durationMs: 3000,
    });
  };

  const handleRescheduleOverdue = async () => {
    if (showDemoReadOnly()) return;
    const todayStr = getTodayDateString();
    try {
      const res = await fetch('/api/study/plan/reschedule-overdue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetDate: todayStr }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao reagendar');

      if (data.count > 0) {
        setPlanItems((prev) =>
          prev.map((p) =>
            p.date < todayStr && p.status !== 'concluido' && p.status !== 'pulado'
              ? { ...p, date: todayStr }
              : p
          )
        );
        setToast({
          id: `toast-overdue-${Date.now()}`,
          message: `${data.count} metas atrasadas movidas para hoje!`,
          durationMs: 4000,
        });
      } else {
        setToast({
          id: `toast-overdue-${Date.now()}`,
          message: 'Nenhuma meta atrasada pendente.',
          durationMs: 3000,
        });
      }
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Erro ao reagendar metas atrasadas');
    }
  };

  const handleUpdatePomodoroConfig = (newConfig: PomodoroConfig) => {
    if (showDemoReadOnly()) return;
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        pomodoroConfig: newConfig,
      },
    }));
    syncQueue.execute('/api/user/preferences', 'PUT', { pomodoro: newConfig }, 'Configurações Pomodoro');
  };

  // =========================================================================
  // RESUMO & AJUSTES
  // =========================================================================
  const handleUpdateQuickSummary = (summary: string) => {
    if (showDemoReadOnly()) return;
    setState((prev) => ({ ...prev, quickSummary: summary }));
    syncQueue.execute('/api/user/preferences', 'PUT', { focusNotes: summary }, 'Notas de Foco');
  };

  const handleUpdateSettings = (newSettings: StudySettings) => {
    if (showDemoReadOnly()) return;
    setState((prev) => ({ ...prev, settings: newSettings }));
    syncQueue.execute('/api/user/preferences', 'PUT', { settings: newSettings }, 'Parâmetros de Estudo');
  };

  const handleImportState = (importedState: AppState) => {
    if (showDemoReadOnly() || !canUseLocalStorage) return;
    setState(importedState);
    saveAppState(importedState);
  };

  const handleResetData = () => {
    if (showDemoReadOnly() || !canUseLocalStorage) return;
    setState(INITIAL_STATE);
    saveAppState(INITIAL_STATE);
  };

  const handleExportBackup = () => {
    const updatedState: AppState = user.isDemo ? state : {
      ...state,
      settings: {
        ...state.settings,
        lastBackupDate: new Date().toISOString(),
      },
    };
    if (canUseLocalStorage) {
      setState(updatedState);
      saveAppState(updatedState);
    }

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

  return (
    <div className={`min-h-screen bg-canvas text-coffee selection:bg-terracotta/20 selection:text-terracotta overflow-x-hidden relative transition-all duration-200 ease-in-out ${
      isSidebarCollapsed ? 'lg:pl-[72px]' : 'lg:pl-64'
    }`}>
      {/* Decorações sutis de atmosfera linho/terracota no fundo da página */}
      <div className="pointer-events-none fixed top-0 right-0 w-[550px] h-[550px] bg-gradient-to-bl from-[#C85A17]/[0.035] via-[#C85A17]/[0.015] to-transparent rounded-bl-full blur-2xl -z-10" />
      {/* Top Navbar & Sidebar com perfil do usuário logado */}
      <Navbar
        currentTab={currentTab}
        onSelectTab={setCurrentTab}
        onOpenRegisterModal={() => setIsRegisterModalOpen(true)}
        totalDays={state.settings.totalTargetDays}
        completedDays={stats.totalCompletedDays}
        todayHours={stats.todayHoursLogged}
        user={user}
        onLogout={handleLogout}
        onOpenTutorial={() => setIsTutorialOpen(true)}
        hasActiveTimer={hasActiveTimer}
        hasOverdueTasks={hasOverdueTasks}
        isSidebarCollapsed={isSidebarCollapsed}
        onToggleSidebar={handleToggleSidebar}
      />

      {user.isDemo && (
        <div className="border-b border-terracotta/20 bg-[#FAF0E5] px-3 py-3 sm:px-6">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-5 gap-y-3">
            <div className="flex items-start gap-2.5 text-sm">
              <Sparkles size={18} className="mt-0.5 shrink-0 text-terracotta" aria-hidden="true" />
              <p className="text-coffee">
                <strong>Modo Demonstração (Somente Leitura)</strong> — Explore o painel livremente.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" disabled={demoLogoutPending} onClick={() => handleDemoLogout('/cadastro')} className="btn-tactile px-3 py-2 text-xs font-bold disabled:opacity-50">
                Criar conta grátis
              </button>
              <button type="button" disabled={demoLogoutPending} onClick={() => handleDemoLogout('/login')} className="btn-secondary-tactile px-3 py-2 text-xs font-bold disabled:opacity-50">
                Sair da demo
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Banner de Migração de Dados Locais (Compacto em 1 linha) */}
      {canUseLocalStorage && showMigrationBanner && (
        <div className="bg-[#FAF6F0] border-b border-surface-border py-2 px-3 sm:px-6 transition-all shadow-xs">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-2.5 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <Sparkles size={15} className="text-terracotta shrink-0" />
              <span className="font-bold text-coffee whitespace-nowrap">
                Dados locais detectados.
              </span>
              <span className="text-coffee-muted hidden sm:inline truncate">
                Importar histórico para sua conta online?
              </span>
              {migrationSummary && (
                <span className="font-semibold text-emerald-800 ml-2 truncate">
                  {migrationSummary}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={handleMigrateLocalData}
                disabled={migrationLoading}
                className="btn-tactile px-3 py-1 text-xs font-bold flex items-center gap-1 cursor-pointer disabled:opacity-50 whitespace-nowrap"
              >
                <CloudCheck size={13} />
                <span>{migrationLoading ? 'Importando...' : 'Importar'}</span>
              </button>
              <button
                onClick={() => setShowMigrationBanner(false)}
                className="btn-secondary-tactile px-2.5 py-1 text-xs font-semibold text-coffee-muted hover:text-coffee rounded-lg whitespace-nowrap cursor-pointer"
              >
                Agora não
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Conteúdo Principal */}
      <main className="max-w-5xl mx-auto px-3 sm:px-6 lg:px-8 pt-3 sm:pt-6 pb-[calc(116px+env(safe-area-inset-bottom,20px))] landscape:pb-[calc(72px+env(safe-area-inset-bottom,16px))] sm:pb-16 pl-[max(0.75rem,env(safe-area-inset-left,0px))] pr-[max(0.75rem,env(safe-area-inset-right,0px))]">
        <div key={currentTab} className="page-enter">
          {/* ABA 1: INÍCIO (HERO DOMINANTE, RÉGUA DA JORNADA & PULSO DO DIA) */}
          {currentTab === 'dashboard' && (
            <InicioDashboard
              priorityTask={priorityTask}
              targetMonthData={targetMonthData}
              completedDays={stats.totalCompletedDays}
              totalTargetDays={state.settings.totalTargetDays}
              remainingDays={stats.remainingDays}
              progressPercent={stats.progressPercent}
              todayHours={stats.todayHoursLogged}
              dailyWorkTargetHours={state.settings.dailyWorkTargetHours}
              dailyOffTargetHours={state.settings.dailyOffTargetHours}
              currentStreak={stats.currentStreak}
              projectedDateStr={stats.projectedDateStr}
              currentMilestoneText={currentMilestoneText}
              last7Days={stats.last7Days}
              isBackupWarning={isBackupWarning}
              onStartStudy={(task) => {
                if (task) {
                  setSelectedTaskIdForPomodoro(task.id);
                }
                setCurrentTab('timer');
              }}
              onOpenRegisterModal={() => setIsRegisterModalOpen(true)}
              onNavigateToTrilha={() => setCurrentTab('trilha')}
              onShareProgress={() => setIsShareModalOpen(true)}
              onExportBackup={handleExportBackup}
              todayPlanItems={planItems.filter((i) => i.date === getTodayDateString())}
              overdueItems={planItems.filter(
                (i) => i.date < getTodayDateString() && i.status !== 'concluido' && i.status !== 'pulado'
              )}
              suggestedTasks={state.tasks.filter((t) => t.status !== 'completed')}
              onTogglePlanItemStatus={handleTogglePlanItemStatus}
              onRescheduleOverdue={handleRescheduleOverdue}
              onAddSuggestedTaskToPlan={(task) => {
                handleAddPlanItem({
                  title: task.title,
                  date: getTodayDateString(),
                  taskId: task.id,
                  priority: 'media',
                  plannedMinutes: 30,
                });
              }}
              onOpenAddPlanModal={() => setIsAddPlanModalOpen(true)}
            />
          )}

          {/* ABA 2: CRONOGRAMA / TRILHA (ORGANIZADA, LIMPA E 100% CUSTOMIZÁVEL) */}
          {currentTab === 'trilha' && (
            <TrilhaEstudos
              tasks={state.tasks}
              months={state.months}
              onToggleStatus={handleToggleTaskStatus}
              onBatchCompleteMonth={handleBatchCompleteMonth}
              onAddTask={handleAddTask}
              onEditTask={handleEditTask}
              onDeleteTask={handleDeleteTask}
              onReorderTask={handleReorderTask}
              onToggleSubtask={handleToggleSubtask}
              onEditMonth={handleEditMonth}
              onAddMonth={handleAddMonth}
              onDeleteMonth={handleDeleteMonth}
              onBatchTaskAction={handleBatchTaskAction}
              onResetCurriculum={handleResetCurriculum}
            />
          )}

          {/* ABA 3: POMODORO TRADICIONAL (REGRA 30 MIN FOCO / 5 MIN DESCANSO) */}
          {currentTab === 'timer' && (
            <TimerPomodoro
              tasks={state.tasks}
              config={state.settings.pomodoroConfig}
              onSessionCompleted={handlePomodoroSessionCompleted}
              onUpdateConfig={handleUpdatePomodoroConfig}
              initialTaskId={selectedTaskIdForPomodoro}
              isDemo={user.isDemo}
            />
          )}

          {/* ABA 4: GRÁFICOS COMPARATIVOS & RANKING */}
          {currentTab === 'metricas' && (
            <GraficosEstudo
              history={state.history}
              leaderboard={state.leaderboard}
              workTargetHours={state.settings.dailyWorkTargetHours}
              offTargetHours={state.settings.dailyOffTargetHours}
              baseDays={state.settings.baseDays || 0}
              totalCompletedDays={stats.totalCompletedDays}
              onStartPomodoro={() => setCurrentTab('timer')}
              isDemo={user.isDemo}
            />
          )}

          {/* ABA 5: AGENDA & CALENDÁRIO DE ESTUDOS (Substitui o Diário) */}
          {currentTab === 'historico' && (
            <AgendaView
              planItems={planItems}
              history={state.history}
              tasks={state.tasks}
              quickSummary={state.quickSummary}
              onUpdateQuickSummary={handleUpdateQuickSummary}
              onAddPlanItem={handleAddPlanItem}
              onTogglePlanItemStatus={handleTogglePlanItemStatus}
              onUpdatePlanItem={handleUpdatePlanItem}
              onDeletePlanItem={handleDeletePlanItem}
              onReschedulePlanItem={handleReschedulePlanItem}
              onRescheduleOverdue={handleRescheduleOverdue}
              onOpenRegistroModal={() => setIsRegisterModalOpen(true)}
              onDeleteRecord={handleDeleteRecord}
              onEditRecord={handleEditRecord}
              onStartStudy={(taskId) => {
                if (taskId) {
                  setSelectedTaskIdForPomodoro(taskId);
                }
                setCurrentTab('timer');
              }}
            />
          )}

          {/* ABA 6: CONFIGURAÇÕES & BACKUP */}
          {currentTab === 'config' && (
            <Configuracoes
              appState={state}
              user={user}
              onUpdateSettings={handleUpdateSettings}
              onImportState={handleImportState}
              onResetData={handleResetData}
              isBackupWarning={isBackupWarning}
              onExportBackup={handleExportBackup}
              onUpdateUser={handleUpdateUser}
              onResetCurriculum={handleResetCurriculum}
              onOpenTutorial={() => setIsTutorialOpen(true)}
            />
          )}
        </div>
      </main>

      {/* Botão Flutuante (FAB) de Registrar no Mobile (< 640px) */}
      {!isRegisterModalOpen && currentTab !== 'timer' && (
        <button
          onClick={() => setIsRegisterModalOpen(true)}
          style={{ bottom: 'calc(64px + env(safe-area-inset-bottom, 0px) + 16px)' }}
          className="sm:hidden fixed right-4 z-40 btn-tactile rounded-full w-12 h-12 shadow-tactile flex items-center justify-center cursor-pointer transition-all active:scale-95"
          title="Registrar Estudo"
          aria-label="Registrar Estudo"
        >
          <Plus className="w-5 h-5 text-white shrink-0" />
        </button>
      )}

      {/* Modal Registrar Dia */}
      <ModalRegistroDia
        isOpen={isRegisterModalOpen}
        onClose={() => setIsRegisterModalOpen(false)}
        onSaveRecord={handleSaveDayRecord}
        tasks={state.tasks}
      />

      {/* Modal Compartilhar Progresso */}
      <ModalCompartilharProgresso
        isOpen={isShareModalOpen}
        onClose={() => setIsShareModalOpen(false)}
        displayName={user?.displayName || 'Aluno Clovin DEV'}
        daysStudied={stats.totalCompletedDays}
        totalTargetDays={state.settings.totalTargetDays}
        hoursToday={stats.todayHoursLogged}
        streakDays={stats.currentStreak}
        recentTopic={priorityTopicTitle}
      />

      {/* Modal Adicionar Meta ao Plano (Global / Início) */}
      <ModalAdicionarItemPlano
        isOpen={isAddPlanModalOpen}
        onClose={() => setIsAddPlanModalOpen(false)}
        selectedDate={getTodayDateString()}
        tasks={state.tasks}
        onSave={handleAddPlanItem}
      />

      {/* Modal Tutorial / Onboarding (5 Passos) */}
      <OnboardingModal
        isOpen={isTutorialOpen}
        onClose={() => setIsTutorialOpen(false)}
      />

      {/* Toast com Desfazer */}
      <ToastUndo toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
