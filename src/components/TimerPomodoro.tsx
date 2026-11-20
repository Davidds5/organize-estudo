'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { StudyTask, PomodoroConfig } from '@/types';
import {
  Play,
  Pause,
  RotateCcw,
  FastForward,
  Sparkles,
  Coffee,
  Layers,
  Settings2,
  CheckCircle2,
  Maximize2,
} from 'lucide-react';
import { triggerHaptic } from '@/utils/haptics';
import {
  PomodoroPreferences,
  WALLPAPER_PRESETS,
  loadPomodoroPreferences,
  savePomodoroPreferences,
  getCustomWallpaper,
} from '@/utils/pomodoroStorage';
import { pomodoroAudio } from '@/utils/pomodoroAudio';
import { ModoFocoFullscreen } from './ModoFocoFullscreen';
import { ModalConfigPomodoro } from './ModalConfigPomodoro';
import { ModalDicaDistracoes } from './ModalDicaDistracoes';

interface TimerPomodoroProps {
  tasks: StudyTask[];
  config: PomodoroConfig;
  onSessionCompleted: (minutes: number, label: string, taskId?: string, taskTitle?: string) => void;
  onUpdateConfig: (newConfig: PomodoroConfig) => void;
  initialTaskId?: string;
}

export type PomodoroMode = 'focus' | 'shortBreak' | 'longBreak';
export type PomodoroTimerStatus = 'idle' | 'running' | 'paused';

interface PersistedTimerData {
  status: PomodoroTimerStatus;
  mode: PomodoroMode;
  secondsRemaining: number;
  totalSeconds: number;
  endTimestamp: number | null;
  selectedTaskId?: string;
  cyclesCompleted?: number;
}

function getPersistedTimerData(fallbackFocusSec: number): PersistedTimerData {
  if (typeof window === 'undefined') {
    return {
      status: 'idle',
      mode: 'focus',
      secondsRemaining: fallbackFocusSec,
      totalSeconds: fallbackFocusSec,
      endTimestamp: null,
    };
  }
  try {
    const raw = localStorage.getItem('organize_estudo_pomodoro_timer_v2');
    if (raw) {
      const p = JSON.parse(raw);
      if (p && typeof p === 'object') {
        if (p.status === 'running' && typeof p.endTimestamp === 'number') {
          const now = Date.now();
          const rem = Math.max(0, Math.ceil((p.endTimestamp - now) / 1000));
          if (rem > 0) {
            return {
              status: 'running',
              mode: p.mode || 'focus',
              secondsRemaining: rem,
              totalSeconds: p.totalSeconds || fallbackFocusSec,
              endTimestamp: p.endTimestamp,
              selectedTaskId: p.selectedTaskId,
              cyclesCompleted: p.cyclesCompleted || 0,
            };
          }
        } else if (p.status === 'paused' && typeof p.secondsRemaining === 'number') {
          return {
            status: 'paused',
            mode: p.mode || 'focus',
            secondsRemaining: p.secondsRemaining,
            totalSeconds: p.totalSeconds || fallbackFocusSec,
            endTimestamp: null,
            selectedTaskId: p.selectedTaskId,
            cyclesCompleted: p.cyclesCompleted || 0,
          };
        }
      }
    }
  } catch {}
  return {
    status: 'idle',
    mode: 'focus',
    secondsRemaining: fallbackFocusSec,
    totalSeconds: fallbackFocusSec,
    endTimestamp: null,
  };
}

export function TimerPomodoro({
  tasks,
  config,
  onSessionCompleted,
  onUpdateConfig,
  initialTaskId,
}: TimerPomodoroProps) {
  // Configuração local de tempos
  const [focusMin, setFocusMin] = useState(config.focusMinutes || 30);
  const [breakMin, setBreakMin] = useState(config.shortBreakMinutes || 5);
  const [longBreakMin, setLongBreakMin] = useState(config.longBreakMinutes || 15);

  const getInitialSeconds = useCallback(
    (m: PomodoroMode) => {
      if (m === 'focus') return focusMin * 60;
      if (m === 'shortBreak') return breakMin * 60;
      return longBreakMin * 60;
    },
    [focusMin, breakMin, longBreakMin]
  );

  // Inicialização preguiçosa síncrona: restaura estado instantaneamente sem piscar 30:00 no F5
  const [initialData] = useState(() => getPersistedTimerData((config.focusMinutes || 30) * 60));
  const [mode, setMode] = useState<PomodoroMode>(initialData.mode);
  const [status, setStatus] = useState<PomodoroTimerStatus>(initialData.status);
  const isRunning = status === 'running';
  const isPaused = status === 'paused';
  const [secondsRemaining, setSecondsRemaining] = useState<number>(initialData.secondsRemaining);
  const [cyclesCompleted, setCyclesCompleted] = useState(initialData.cyclesCompleted || 0);

  // Modais e Telas
  const [isConfigOpen, setIsConfigOpen] = useState(false);
  const [isFullscreenOpen, setIsFullscreenOpen] = useState(false);
  const [isDistractionModalOpen, setIsDistractionModalOpen] = useState(false);

  // Preferências salvas localmente
  const [prefs, setPrefs] = useState<PomodoroPreferences>(loadPomodoroPreferences);
  const [customWallpaperUrl, setCustomWallpaperUrl] = useState<string | null>(null);

  // Carrega papel de parede customizado do IndexedDB
  useEffect(() => {
    getCustomWallpaper().then((url) => {
      if (url) setCustomWallpaperUrl(url);
    });
  }, []);

  // Seleção de Aula vinculada
  const defaultTask =
    tasks.find((t) => t.status === 'in_progress') ||
    tasks.find((t) => t.status === 'pending');
  const [selectedTaskId, setSelectedTaskId] = useState<string>(
    initialTaskId || initialData.selectedTaskId || defaultTask?.id || ''
  );

  useEffect(() => {
    if (initialTaskId) {
      setSelectedTaskId(initialTaskId);
    }
  }, [initialTaskId]);

  // Timestamp absoluto para imunidade a bloqueio de tela no celular
  const endTimestampRef = useRef<number | null>(initialData.endTimestamp);
  const timerIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const lastTickedSecondRef = useRef<number | null>(null);

  // Sincroniza timer com visibilidade da aba para recalcular tempo exato
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const handleVis = () => {
      if (document.visibilityState === 'visible' && endTimestampRef.current && status === 'running') {
        const now = Date.now();
        const rem = Math.max(0, Math.ceil((endTimestampRef.current - now) / 1000));
        setSecondsRemaining(rem);
      }
    };
    document.addEventListener('visibilitychange', handleVis);
    return () => document.removeEventListener('visibilitychange', handleVis);
  }, [status]);

  // Persiste estado do timer no localStorage para sobreviver a recarregamentos
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      if (status === 'idle') {
        localStorage.removeItem('organize_estudo_pomodoro_timer_v2');
      } else {
        const toSave = {
          status,
          mode,
          secondsRemaining,
          totalSeconds: getInitialSeconds(mode),
          endTimestamp: endTimestampRef.current,
          selectedTaskId,
          cyclesCompleted,
          savedAt: Date.now(),
        };
        localStorage.setItem('organize_estudo_pomodoro_timer_v2', JSON.stringify(toSave));
      }
    } catch {
      // Ignora quota excedida
    }
  }, [status, mode, secondsRemaining, selectedTaskId, cyclesCompleted, getInitialSeconds]);

  // Atualiza tempo APENAS quando o timer está ocioso (idle)
  // Nunca sobrescreve o tempo quando pausado ou rodando!
  useEffect(() => {
    if (status === 'idle') {
      setSecondsRemaining(getInitialSeconds(mode));
    }
  }, [mode, focusMin, breakMin, longBreakMin, status, getInitialSeconds]);

  const selectedTaskObj = tasks.find((t) => t.id === selectedTaskId);

  // Notificação do Navegador ao concluir
  const triggerNotification = useCallback((title: string, body: string) => {
    if (typeof window === 'undefined') return;
    try {
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker
          .getRegistration()
          .then((reg) => {
            if (reg && 'showNotification' in reg) {
              reg.showNotification(title, {
                body,
                icon: '/icon-192.png',
                badge: '/icon-192.png',
                tag: 'pomodoro-timer',
              });
              return;
            }
            if ('Notification' in window && Notification.permission === 'granted') {
              new Notification(title, { body, icon: '/icon-192.png' });
            }
          })
          .catch(() => {
            if ('Notification' in window && Notification.permission === 'granted') {
              new Notification(title, { body, icon: '/icon-192.png' });
            }
          });
      } else if ('Notification' in window && Notification.permission === 'granted') {
        new Notification(title, { body, icon: '/icon-192.png' });
      }
    } catch {
      // Ignora restrição
    }
  }, []);

  // Loop do timer com timestamp absoluto
  useEffect(() => {
    if (isRunning) {
      endTimestampRef.current = Date.now() + secondsRemaining * 1000;
      lastTickedSecondRef.current = secondsRemaining;

      // Inicia ruído marrom contínuo se selecionado
      if (prefs.soundEnabled && prefs.soundType === 'brown' && (mode === 'focus' || prefs.playInBreak)) {
        pomodoroAudio.startBrownNoise(prefs.soundVolume);
      }

      timerIntervalRef.current = setInterval(() => {
        if (!endTimestampRef.current) return;

        const now = Date.now();
        const diffMs = endTimestampRef.current - now;
        const remainingSec = Math.max(0, Math.ceil(diffMs / 1000));

        setSecondsRemaining(remainingSec);

        // Tique-taque sintetizado sincronizado por timestamp (sem atraso acumulado)
        if (remainingSec !== lastTickedSecondRef.current) {
          lastTickedSecondRef.current = remainingSec;

          if (
            prefs.soundEnabled &&
            prefs.soundType !== 'silence' &&
            prefs.soundType !== 'brown' &&
            (mode === 'focus' || prefs.playInBreak) &&
            document.visibilityState === 'visible'
          ) {
            pomodoroAudio.playTick(prefs.soundType, remainingSec % 2 === 0, prefs.soundVolume);
          }
        }

        if (remainingSec <= 0) {
          clearInterval(timerIntervalRef.current!);
          endTimestampRef.current = null;
          setStatus('idle');
          pomodoroAudio.stopBrownNoise();
          pomodoroAudio.playFinishChime(prefs.soundVolume);
          triggerHaptic(20);

          if (mode === 'focus') {
            const newCycles = cyclesCompleted + 1;
            setCyclesCompleted(newCycles);

            onSessionCompleted(
              focusMin,
              `Pomodoro ${focusMin}m Concluído`,
              selectedTaskObj?.id,
              selectedTaskObj?.title
            );

            triggerNotification(
              '🍅 Bloco de Foco Concluído!',
              `Parabéns! Você concluiu ${focusMin} min de foco. Hora de descansar.`
            );

            // Se atingiu múltiplos de 4 ciclos, vai para descanso longo
            if (newCycles % (config.cyclesBeforeLongBreak || 4) === 0) {
              setMode('longBreak');
              setSecondsRemaining(getInitialSeconds('longBreak'));
            } else {
              setMode('shortBreak');
              setSecondsRemaining(getInitialSeconds('shortBreak'));
            }
          } else {
            // Fim do descanso
            setMode('focus');
            setSecondsRemaining(getInitialSeconds('focus'));
            triggerNotification('⏰ Descanso Finalizado!', 'Pronto para o próximo bloco de foco?');
          }
        }
      }, 250);
    } else {
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
      }
      pomodoroAudio.stopBrownNoise();
    }

    return () => {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
      pomodoroAudio.stopBrownNoise();
    };
  }, [
    isRunning,
    mode,
    focusMin,
    breakMin,
    longBreakMin,
    cyclesCompleted,
    config,
    selectedTaskObj,
    onSessionCompleted,
    prefs,
    triggerNotification,
  ]);

  // Atualiza título da aba com tempo restante
  useEffect(() => {
    if (typeof document === 'undefined') return;

    if (isRunning) {
      const minutes = Math.floor(secondsRemaining / 60);
      const seconds = secondsRemaining % 60;
      const formatted = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
      const modeLabel = mode === 'focus' ? 'Foco' : 'Descanso';
      document.title = `${formatted} · ${modeLabel} | OrganizeEstudo`;
    } else {
      document.title = 'OrganizeEstudo · Clovin DEV';
    }

    return () => {
      document.title = 'OrganizeEstudo · Clovin DEV';
    };
  }, [isRunning, secondsRemaining, mode]);

  // Tecla F para alternar tela cheia no desktop
  useEffect(() => {
    const handleGlobalKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        handleToggleFullscreen();
      }
    };

    window.addEventListener('keydown', handleGlobalKey);
    return () => window.removeEventListener('keydown', handleGlobalKey);
  }, [isFullscreenOpen, prefs.hideDistractionTip]);

  const handleStart = async () => {
    // Inicializa Web Audio API na primeira interação do usuário
    await pomodoroAudio.resume();

    // Solicita permissão de notificação se ainda não solicitada
    if (typeof window !== 'undefined' && 'Notification' in window) {
      if (Notification.permission === 'default') {
        Notification.requestPermission().catch(() => {});
      }
    }

    endTimestampRef.current = Date.now() + secondsRemaining * 1000;
    setStatus('running');
  };

  const handlePause = () => {
    if (endTimestampRef.current) {
      const now = Date.now();
      const rem = Math.max(0, Math.ceil((endTimestampRef.current - now) / 1000));
      setSecondsRemaining(rem);
    }
    endTimestampRef.current = null;
    setStatus('paused');
    pomodoroAudio.stopBrownNoise();
  };

  const handleReset = () => {
    endTimestampRef.current = null;
    setStatus('idle');
    pomodoroAudio.stopBrownNoise();
    setSecondsRemaining(getInitialSeconds(mode));
    if (typeof window !== 'undefined') {
      try {
        localStorage.removeItem('organize_estudo_pomodoro_timer_v2');
      } catch {
        // Silêncio
      }
    }
  };

  const handleSkip = () => {
    endTimestampRef.current = null;
    setStatus('idle');
    pomodoroAudio.stopBrownNoise();
    if (mode === 'focus') {
      setMode('shortBreak');
      setSecondsRemaining(getInitialSeconds('shortBreak'));
    } else {
      setMode('focus');
      setSecondsRemaining(getInitialSeconds('focus'));
    }
  };

  const handleManualFinishFocus = () => {
    if (mode !== 'focus') return;

    // Concluir antes do fim: contar só o tempo realmente decorrido (duração menos restante)
    const totalDurationSec = getInitialSeconds('focus');
    const elapsedSec = Math.max(0, totalDurationSec - secondsRemaining);
    const elapsedMin = Math.max(1, Math.round(elapsedSec / 60));

    // Confirmação quando o bloco for concluído antecipadamente (com timer rodando ou pausado)
    if (secondsRemaining > 0) {
      const confirmed = typeof window === 'undefined' ? true : window.confirm(`Registrar ${elapsedMin} min?`);
      if (!confirmed) {
        return;
      }
    }

    triggerHaptic(20);
    endTimestampRef.current = null;
    setStatus('idle');
    pomodoroAudio.stopBrownNoise();
    pomodoroAudio.playFinishChime(prefs.soundVolume);
    const newCycles = cyclesCompleted + 1;
    setCyclesCompleted(newCycles);

    onSessionCompleted(
      elapsedMin,
      `Pomodoro ${elapsedMin}m Concluído`,
      selectedTaskObj?.id,
      selectedTaskObj?.title
    );
    setMode('shortBreak');
    setSecondsRemaining(getInitialSeconds('shortBreak'));
  };

  const handleToggleFullscreen = () => {
    if (!isFullscreenOpen) {
      if (!prefs.hideDistractionTip) {
        setIsDistractionModalOpen(true);
      }
      setIsFullscreenOpen(true);
      // Solicitação de Fullscreen nativo iniciada pelo clique do usuário (para esconder a barra do Chrome no Android)
      try {
        if (typeof document !== 'undefined' && !document.fullscreenElement) {
          const docEl = document.documentElement;
          const req = docEl.requestFullscreen || (docEl as any).webkitRequestFullscreen;
          if (req) {
            req.call(docEl).catch(() => {});
          }
        }
      } catch {
        // Fallback suave para overlay
      }
    } else {
      setIsFullscreenOpen(false);
      try {
        if (typeof document !== 'undefined' && document.fullscreenElement) {
          const exit = document.exitFullscreen || (document as any).webkitExitFullscreen;
          if (exit) {
            exit.call(document).catch(() => {});
          }
        }
      } catch {
        // Silêncio
      }
    }
  };

  const handleDismissDistractionModal = (dontShowAgain: boolean) => {
    if (dontShowAgain) {
      const updated = { ...prefs, hideDistractionTip: true };
      setPrefs(updated);
      savePomodoroPreferences(updated);
    }
    setIsDistractionModalOpen(false);
  };

  const handleSavePreferences = (newPrefs: PomodoroPreferences) => {
    setPrefs(newPrefs);
    savePomodoroPreferences(newPrefs);
  };

  const handleToggleOled = () => {
    const updated = { ...prefs, darkModeOled: !prefs.darkModeOled };
    setPrefs(updated);
    savePomodoroPreferences(updated);
  };

  const handleToggleSound = () => {
    const updated = { ...prefs, soundEnabled: !prefs.soundEnabled };
    setPrefs(updated);
    savePomodoroPreferences(updated);
  };

  const handleToggleFlipTheme = () => {
    const nextTheme: 'default' | 'terracotta' = prefs.flipTheme === 'terracotta' ? 'default' : 'terracotta';
    const updated = { ...prefs, flipTheme: nextTheme };
    setPrefs(updated);
    savePomodoroPreferences(updated);
  };

  // Formatação
  const minutes = Math.floor(secondsRemaining / 60);
  const seconds = secondsRemaining % 60;
  const timeFormatted = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;

  const currentTotalSeconds = getInitialSeconds(mode);
  const progressPercent = Math.max(
    0,
    Math.min(100, Math.round(((currentTotalSeconds - secondsRemaining) / currentTotalSeconds) * 100))
  );

  // Background style do card quando ativado "applyToCard"
  const activePreset = WALLPAPER_PRESETS.find((p) => p.id === prefs.wallpaperId);
  const hasCardWallpaper = prefs.applyToCard && prefs.wallpaperId !== 'none';
  const cardStyle: React.CSSProperties = {};
  if (hasCardWallpaper) {
    if (prefs.wallpaperId === 'custom' && customWallpaperUrl) {
      cardStyle.backgroundImage = `url(${customWallpaperUrl})`;
      cardStyle.backgroundSize = 'cover';
      cardStyle.backgroundPosition = 'center';
    } else if (activePreset) {
      cardStyle.background = activePreset.cssBackground;
    }
  }

  return (
    <div className="space-y-5 max-w-2xl mx-auto">
      {/* Seletor de Modos Táteis: Foco (30m) vs Descanso (5m) vs Descanso Longo (15m) */}
      <div className="flex items-center justify-center gap-2 bg-[#FAF7F2] p-1.5 rounded-2xl border border-[#E8E1D7] shadow-xs relative overflow-hidden animate-reveal stagger-1">
        {/* Decoração sutil no canto */}
        <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-bl from-[#C85A17]/[0.035] to-transparent rounded-bl-full pointer-events-none" />
        <button
          onClick={() => {
            endTimestampRef.current = null;
            setStatus('idle');
            setMode('focus');
            setSecondsRemaining(getInitialSeconds('focus'));
          }}
          className={`flex-1 py-2 sm:py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer press ${
            mode === 'focus' ? 'btn-tactile shadow-xs' : 'text-coffee-muted hover:text-coffee'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          <span>Foco ({focusMin}m)</span>
        </button>

        <button
          onClick={() => {
            endTimestampRef.current = null;
            setStatus('idle');
            setMode('shortBreak');
            setSecondsRemaining(getInitialSeconds('shortBreak'));
          }}
          className={`flex-1 py-2 sm:py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer press ${
            mode === 'shortBreak'
              ? 'btn-tactile bg-emerald-600 shadow-xs'
              : 'text-coffee-muted hover:text-coffee'
          }`}
        >
          <Coffee className="w-4 h-4" />
          <span>Descanso ({breakMin}m)</span>
        </button>

        <button
          onClick={() => {
            endTimestampRef.current = null;
            setStatus('idle');
            setMode('longBreak');
            setSecondsRemaining(getInitialSeconds('longBreak'));
          }}
          className={`hidden xs:flex flex-1 py-2 sm:py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold transition-all items-center justify-center gap-1.5 cursor-pointer press ${
            mode === 'longBreak'
              ? 'btn-tactile bg-[#8E3608] shadow-xs'
              : 'text-coffee-muted hover:text-coffee'
          }`}
        >
          <span>☕ Longo ({longBreakMin}m)</span>
        </button>
      </div>

      {/* Card Principal do Pomodoro */}
      <div
        className={`bg-[#FAF7F2] rounded-3xl p-6 sm:p-8 border border-[#E8E1D7] shadow-xs text-center relative overflow-hidden transition-all hover-lift animate-reveal stagger-2 ${
          hasCardWallpaper && prefs.wallpaperOverlay === 'dark' ? 'text-white' : 'text-coffee'
        }`}
        style={cardStyle}
      >
        {/* Decoração sutil de calor de linho/terracota no canto */}
        <div className="absolute top-0 right-0 w-52 h-52 bg-gradient-to-bl from-[#C85A17]/[0.06] via-[#C85A17]/[0.025] to-transparent rounded-bl-full pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-36 h-36 bg-gradient-to-tr from-[#A25265]/[0.025] to-transparent rounded-tr-full pointer-events-none" />
        {/* Overlay se papel de parede ativo no card */}
        {hasCardWallpaper && (
          <div
            className={`absolute inset-0 pointer-events-none ${
              prefs.wallpaperOverlay === 'dark' ? 'bg-black/60' : 'bg-[#FAF7F2]/80'
            }`}
            style={{
              backdropFilter: prefs.wallpaperBlur > 0 ? `blur(${prefs.wallpaperBlur}px)` : 'none',
              WebkitBackdropFilter: prefs.wallpaperBlur > 0 ? `blur(${prefs.wallpaperBlur}px)` : 'none',
            }}
          />
        )}

        {/* Topo do Card: Seleção de Aula, Tela Cheia e Ajustes */}
        <div className="relative z-10 flex items-center justify-between mb-4 pb-3 border-b border-surface-border/60 gap-2">
          {mode === 'focus' ? (
            <div className="flex items-center gap-2 text-left min-w-0 flex-1">
              <Layers className="w-4 h-4 text-terracotta flex-shrink-0" />
              <div className="min-w-0 flex-1">
                <span className="text-xs font-bold text-coffee-muted uppercase tracking-wider block">
                  Aula em Foco:
                </span>
                <select
                  value={selectedTaskId}
                  onChange={(e) => setSelectedTaskId(e.target.value)}
                  className="bg-canvas border border-surface-border rounded-xl px-2.5 py-1.5 text-xs font-bold text-coffee focus:outline-none focus:border-terracotta w-full max-w-[240px] sm:max-w-xs truncate min-h-[38px] cursor-pointer"
                >
                  <option value="">Foco Livre (Sem aula específica)</option>
                  {tasks.map((t) => (
                    <option key={t.id} value={t.id}>
                      Mês {t.month} • {t.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-left min-w-0 flex-1 text-xs font-semibold text-emerald-800">
              <Coffee className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              <span className="truncate">Modo Descanso ativo. Relaxe e hidrate-se! ☕</span>
            </div>
          )}

          {/* Botões do Topo: Tela Cheia e Ajustes */}
          <div className="flex items-center gap-1.5 shrink-0">
            {/* Botão Tela Cheia (Modo Foco Imersivo) */}
            <button
              onClick={handleToggleFullscreen}
              className="btn-secondary-tactile p-2 rounded-xl text-coffee hover:text-terracotta min-h-[44px] min-w-[44px] flex items-center justify-center shrink-0 cursor-pointer"
              title="Modo Foco em Tela Cheia (Tecla F)"
              aria-label="Abrir Modo Foco em Tela Cheia"
            >
              <Maximize2 className="w-4 h-4" />
            </button>

            {/* Botão de Ajustes do Pomodoro */}
            <button
              onClick={() => setIsConfigOpen(true)}
              className="btn-secondary-tactile p-2 rounded-xl text-coffee-muted hover:text-coffee min-h-[44px] min-w-[44px] flex items-center justify-center shrink-0 cursor-pointer"
              title="Ajustes de Tempo, Som e Clima"
              aria-label="Ajustar Minutos e Áudio do Pomodoro"
            >
              <Settings2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Display do Cronômetro Pomodoro */}
        <div className="relative z-10 my-6 sm:my-8">
          <div className="inline-block relative">
            <div
              className={`text-7xl sm:text-8xl md:text-9xl font-black font-mono tabular-nums tracking-tighter ${
                hasCardWallpaper && prefs.wallpaperOverlay === 'dark'
                  ? mode === 'focus'
                    ? 'text-white'
                    : 'text-emerald-400'
                  : mode === 'focus'
                  ? 'text-[#1F140E]'
                  : mode === 'shortBreak'
                  ? 'text-emerald-700'
                  : 'text-[#8E3608]'
              }`}
            >
              {timeFormatted}
            </div>

            {/* Barra de Progresso Suave */}
            <div className="w-full max-w-xs mx-auto h-2 bg-canvas rounded-full overflow-hidden mt-3 border border-surface-border">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  mode === 'focus'
                    ? 'bg-gradient-to-r from-[#C85A17] to-[#8E3608]'
                    : 'bg-emerald-600'
                }`}
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          <p className="text-xs sm:text-sm text-coffee-muted font-medium mt-3">
            {mode === 'focus'
              ? '🎯 Foco profundo total. Zero distrações ou redes sociais.'
              : '☕ Respire, beba água e descanse os olhos da tela.'}
          </p>
        </div>

        {/* Botões Táteis de Ação: Iniciar em largura total + botões de suporte */}
        <div className="relative z-10 space-y-2.5 pt-2 max-w-md mx-auto w-full">
          {!isRunning ? (
            <button
              onClick={handleStart}
              className={`btn-tactile w-full py-3.5 rounded-2xl text-base font-extrabold flex items-center justify-center gap-2 min-h-[48px] cursor-pointer ${
                mode !== 'focus' ? 'bg-emerald-600' : ''
              }`}
            >
              <Play className="w-5 h-5 fill-current" />
              <span>
                {isPaused
                  ? mode === 'focus'
                    ? 'Retomar Foco'
                    : 'Retomar Descanso'
                  : mode === 'focus'
                  ? 'Iniciar Foco'
                  : 'Iniciar Descanso'}
              </span>
            </button>
          ) : (
            <button
              onClick={handlePause}
              className="btn-tactile w-full py-3.5 rounded-2xl text-base font-extrabold flex items-center justify-center gap-2 bg-[#8E3608] min-h-[48px] cursor-pointer"
            >
              <Pause className="w-5 h-5 fill-current" />
              <span>Pausar</span>
            </button>
          )}

          <div className={`grid gap-2 w-full ${mode === 'focus' ? 'grid-cols-3' : 'grid-cols-2'}`}>
            <button
              onClick={handleReset}
              className="btn-secondary-tactile px-3 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 min-h-[44px] cursor-pointer"
              title="Reiniciar"
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" />
              <span>Reiniciar</span>
            </button>

            <button
              onClick={handleSkip}
              className="btn-secondary-tactile px-3 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 min-h-[44px] cursor-pointer"
              title="Pular para próximo modo"
            >
              <FastForward className="w-3.5 h-3.5 shrink-0" />
              <span>Pular</span>
            </button>

            {mode === 'focus' && (
              <button
                onClick={handleManualFinishFocus}
                className="btn-secondary-tactile px-2 py-2.5 rounded-xl text-xs font-bold text-emerald-800 border-emerald-300 bg-emerald-50 hover:border-emerald-500 flex items-center justify-center gap-1 min-h-[44px] cursor-pointer"
                title="Concluir este bloco de foco agora e somar no histórico"
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span className="truncate">Concluir</span>
              </button>
            )}
          </div>
        </div>

        {/* Contador de Ciclos Concluídos */}
        <div className="relative z-10 mt-8 pt-5 border-t border-surface-border flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <span className="font-bold text-coffee">Ciclos de Foco Hoje:</span>
            <div className="flex items-center gap-1">
              {Array.from({ length: Math.min(8, Math.max(4, cyclesCompleted + 1)) }).map((_, i) => (
                <span
                  key={i}
                  className={`text-base ${
                    i < cyclesCompleted ? 'opacity-100 scale-110' : 'opacity-25 grayscale'
                  }`}
                  title={`Ciclo ${i + 1}`}
                >
                  🍅
                </span>
              ))}
            </div>
          </div>

          <span className="font-mono font-bold text-terracotta">
            {cyclesCompleted} ciclos ({((cyclesCompleted * focusMin) / 60).toFixed(1)}h)
          </span>
        </div>
      </div>

      {/* Modal de Ajustes Completo (Tempos, Sons, Wallpaper) */}
      <ModalConfigPomodoro
        isOpen={isConfigOpen}
        onClose={() => setIsConfigOpen(false)}
        config={config}
        onSaveConfig={(newConfig) => {
          setFocusMin(newConfig.focusMinutes);
          setBreakMin(newConfig.shortBreakMinutes);
          setLongBreakMin(newConfig.longBreakMinutes);
          onUpdateConfig(newConfig);
        }}
        prefs={prefs}
        onSavePrefs={handleSavePreferences}
        customWallpaperUrl={customWallpaperUrl}
        onCustomWallpaperChange={setCustomWallpaperUrl}
      />

      {/* Overlay Modo Foco em Tela Cheia */}
      <ModoFocoFullscreen
        isOpen={isFullscreenOpen}
        onClose={() => setIsFullscreenOpen(false)}
        mode={mode}
        timeFormatted={timeFormatted}
        progressPercent={progressPercent}
        secondsRemaining={secondsRemaining}
        totalSeconds={getInitialSeconds(mode)}
        isRunning={isRunning}
        status={status}
        cyclesCompleted={cyclesCompleted}
        focusMin={focusMin}
        selectedTaskTitle={selectedTaskObj?.title}
        prefs={prefs}
        customWallpaperUrl={customWallpaperUrl}
        onStart={handleStart}
        onPause={handlePause}
        onReset={handleReset}
        onSkip={handleSkip}
        onFinishFocus={handleManualFinishFocus}
        onToggleOled={handleToggleOled}
        onToggleSound={handleToggleSound}
        onToggleFlipTheme={handleToggleFlipTheme}
      />

      {/* Modal Dica Foco Sem Distrações (Dispensável) */}
      <ModalDicaDistracoes
        isOpen={isDistractionModalOpen}
        onClose={handleDismissDistractionModal}
      />
    </div>
  );
}
