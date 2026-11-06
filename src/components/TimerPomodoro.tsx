'use client';

import React, { useState, useEffect, useRef } from 'react';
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
} from 'lucide-react';
import { triggerHaptic } from '@/utils/haptics';

interface TimerPomodoroProps {
  tasks: StudyTask[];
  config: PomodoroConfig;
  onSessionCompleted: (minutes: number, label: string, taskId?: string, taskTitle?: string) => void;
  onUpdateConfig: (newConfig: PomodoroConfig) => void;
}

type PomodoroMode = 'focus' | 'shortBreak' | 'longBreak';

export function TimerPomodoro({
  tasks,
  config,
  onSessionCompleted,
  onUpdateConfig,
}: TimerPomodoroProps) {
  const [mode, setMode] = useState<PomodoroMode>('focus');
  const [isRunning, setIsRunning] = useState(false);
  const [cyclesCompleted, setCyclesCompleted] = useState(0);
  const [isConfigOpen, setIsConfigOpen] = useState(false);

  // Configuração local editável
  const [focusMin, setFocusMin] = useState(config.focusMinutes || 30);
  const [breakMin, setBreakMin] = useState(config.shortBreakMinutes || 5);
  const [longBreakMin, setLongBreakMin] = useState(config.longBreakMinutes || 15);

  // Seleção de Aula vinculada
  const defaultTask =
    tasks.find((t) => t.status === 'in_progress') ||
    tasks.find((t) => t.status === 'pending');
  const [selectedTaskId, setSelectedTaskId] = useState<string>(defaultTask?.id || '');

  // Tempo em segundos
  const getInitialSeconds = (m: PomodoroMode) => {
    if (m === 'focus') return focusMin * 60;
    if (m === 'shortBreak') return breakMin * 60;
    return longBreakMin * 60;
  };

  const [secondsRemaining, setSecondsRemaining] = useState(getInitialSeconds('focus'));

  // Timestamp absoluto para imunidade a bloqueio de tela no celular
  const endTimestampRef = useRef<number | null>(null);
  const timerIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Atualiza tempo quando troca de modo ou muda configuração
  useEffect(() => {
    if (!isRunning) {
      setSecondsRemaining(getInitialSeconds(mode));
    }
  }, [mode, focusMin, breakMin, longBreakMin]);

  const selectedTaskObj = tasks.find((t) => t.id === selectedTaskId);

  // Loop do timer com timestamp
  useEffect(() => {
    if (isRunning) {
      endTimestampRef.current = Date.now() + secondsRemaining * 1000;

      timerIntervalRef.current = setInterval(() => {
        if (!endTimestampRef.current) return;

        const now = Date.now();
        const diffMs = endTimestampRef.current - now;
        const remainingSec = Math.max(0, Math.ceil(diffMs / 1000));

        setSecondsRemaining(remainingSec);

        if (remainingSec <= 0) {
          clearInterval(timerIntervalRef.current!);
          setIsRunning(false);
          playBeep();
          triggerHaptic(15);

          if (mode === 'focus') {
            const newCycles = cyclesCompleted + 1;
            setCyclesCompleted(newCycles);

            onSessionCompleted(
              focusMin,
              `Pomodoro ${focusMin}m Concluído`,
              selectedTaskObj?.id,
              selectedTaskObj?.title
            );

            // Se atingiu múltiplos de 4 ciclos, vai para descanso longo, senão descanso curto
            if (newCycles % (config.cyclesBeforeLongBreak || 4) === 0) {
              setMode('longBreak');
              alert(`🎉 Parabéns! 4 ciclos concluídos (${(newCycles * focusMin) / 60}h de estudo). Hora do descanso longo de ${longBreakMin} min!`);
            } else {
              setMode('shortBreak');
              alert(`🍅 Bloco de foco de ${focusMin}m concluído! Hora de descansar ${breakMin} minutos.`);
            }
          } else {
            // Fim do descanso
            setMode('focus');
            alert('⏰ Descanso finalizado! Pronto para o próximo bloco de foco?');
          }
        }
      }, 500);
    } else {
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
      }
    }

    return () => {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    };
  }, [isRunning, mode, focusMin, breakMin, longBreakMin, cyclesCompleted, config, selectedTaskObj, onSessionCompleted]);

  const playBeep = () => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.frequency.setValueAtTime(587.33, audioCtx.currentTime);
      gain.gain.setValueAtTime(0.2, audioCtx.currentTime);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.4);
    } catch {
      // Ignora erro
    }
  };

  const handleStart = () => setIsRunning(true);
  const handlePause = () => setIsRunning(false);

  const handleReset = () => {
    setIsRunning(false);
    setSecondsRemaining(getInitialSeconds(mode));
  };

  const handleSkip = () => {
    setIsRunning(false);
    if (mode === 'focus') {
      setMode('shortBreak');
    } else {
      setMode('focus');
    }
  };

  const handleManualFinishFocus = () => {
    if (mode !== 'focus') return;
    triggerHaptic(15);
    setIsRunning(false);
    const newCycles = cyclesCompleted + 1;
    setCyclesCompleted(newCycles);
    onSessionCompleted(
      focusMin,
      `Pomodoro ${focusMin}m Concluído`,
      selectedTaskObj?.id,
      selectedTaskObj?.title
    );
    setMode('shortBreak');
  };

  const handleSaveConfig = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateConfig({
      focusMinutes: focusMin,
      shortBreakMinutes: breakMin,
      longBreakMinutes: longBreakMin,
      cyclesBeforeLongBreak: 4,
    });
    setIsConfigOpen(false);
  };

  // Formatação
  const minutes = Math.floor(secondsRemaining / 60);
  const seconds = secondsRemaining % 60;
  const timeFormatted = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;

  const currentTotalSeconds = getInitialSeconds(mode);
  const progressPercent = Math.max(0, Math.min(100, Math.round(((currentTotalSeconds - secondsRemaining) / currentTotalSeconds) * 100)));

  return (
    <div className="space-y-5 max-w-2xl mx-auto">
      {/* Seletor de Modos Táteis: Foco (30m) vs Descanso (5m) vs Descanso Longo (15m) */}
      <div className="flex items-center justify-center gap-2 bg-card p-1.5 rounded-2xl border border-surface-border shadow-xs">
        <button
          onClick={() => {
            setIsRunning(false);
            setMode('focus');
          }}
          className={`flex-1 py-2 sm:py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-1.5 ${
            mode === 'focus'
              ? 'btn-tactile shadow-xs'
              : 'text-coffee-muted hover:text-coffee'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          Foco ({focusMin}m)
        </button>

        <button
          onClick={() => {
            setIsRunning(false);
            setMode('shortBreak');
          }}
          className={`flex-1 py-2 sm:py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-1.5 ${
            mode === 'shortBreak'
              ? 'btn-tactile bg-emerald-600 shadow-xs'
              : 'text-coffee-muted hover:text-coffee'
          }`}
        >
          <Coffee className="w-4 h-4" />
          Descanso ({breakMin}m)
        </button>

        <button
          onClick={() => {
            setIsRunning(false);
            setMode('longBreak');
          }}
          className={`hidden xs:flex flex-1 py-2 sm:py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold transition-all items-center justify-center gap-1.5 ${
            mode === 'longBreak'
              ? 'btn-tactile bg-[#8E3608] shadow-xs'
              : 'text-coffee-muted hover:text-coffee'
          }`}
        >
          ☕ Longo ({longBreakMin}m)
        </button>
      </div>

      {/* Card Principal do Pomodoro */}
      <div className="bg-card rounded-3xl p-6 sm:p-8 border border-surface-border shadow-sm text-center relative overflow-hidden">
        {/* Topo: Seleção de Aula e Ajustes */}
        <div className="flex items-center justify-between mb-4 pb-3 border-b border-surface-border/60 gap-2">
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

          <button
            onClick={() => setIsConfigOpen(!isConfigOpen)}
            className="btn-secondary-tactile p-2 rounded-xl text-coffee-muted hover:text-coffee min-h-[44px] min-w-[44px] flex items-center justify-center shrink-0 cursor-pointer"
            title="Ajustar Minutos do Pomodoro"
            aria-label="Ajustar Minutos do Pomodoro"
          >
            <Settings2 className="w-4 h-4" />
          </button>
        </div>

        {/* Display do Cronômetro Pomodoro */}
        <div className="my-6 sm:my-8 relative">
          <div className="inline-block relative">
            <div
              className={`text-7xl sm:text-8xl md:text-9xl font-black font-mono tabular-nums tracking-tighter ${
                mode === 'focus'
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
        <div className="space-y-2.5 pt-2 max-w-md mx-auto w-full">
          {!isRunning ? (
            <button
              onClick={handleStart}
              className={`btn-tactile w-full py-3.5 rounded-2xl text-base font-extrabold flex items-center justify-center gap-2 min-h-[48px] cursor-pointer ${
                mode !== 'focus' ? 'bg-emerald-600' : ''
              }`}
            >
              <Play className="w-5 h-5 fill-current" />
              <span>{mode === 'focus' ? 'Iniciar Foco' : 'Iniciar Descanso'}</span>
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
        <div className="mt-8 pt-5 border-t border-surface-border flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <span className="font-bold text-coffee">Ciclos de Foco Hoje:</span>
            <div className="flex items-center gap-1">
              {Array.from({ length: Math.min(8, Math.max(4, cyclesCompleted + 1)) }).map((_, i) => (
                <span
                  key={i}
                  className={`text-base ${i < cyclesCompleted ? 'opacity-100 scale-110' : 'opacity-25 grayscale'}`}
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

      {/* Modal de Configuração Rápida dos Minutos */}
      {isConfigOpen && (
        <div className="bg-card rounded-2xl p-5 border border-surface-border shadow-sm space-y-4 animate-fade-in">
          <h3 className="text-sm font-bold text-coffee flex items-center gap-2">
            <Settings2 className="w-4 h-4 text-terracotta" />
            Ajustar Tempos do Pomodoro (Regra Simples):
          </h3>

          <form onSubmit={handleSaveConfig} className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="bg-canvas p-3 rounded-xl border border-surface-border space-y-1">
              <span className="font-bold text-coffee block">🎯 Tempo de Foco:</span>
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  min={5}
                  max={120}
                  value={focusMin}
                  onChange={(e) => setFocusMin(Number(e.target.value))}
                  className="w-full px-2 py-1 bg-white rounded border border-surface-border font-mono font-bold text-coffee"
                />
                <span className="font-mono text-coffee-faint">min</span>
              </div>
            </div>

            <div className="bg-canvas p-3 rounded-xl border border-surface-border space-y-1">
              <span className="font-bold text-coffee block">☕ Descanso Curto:</span>
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={breakMin}
                  onChange={(e) => setBreakMin(Number(e.target.value))}
                  className="w-full px-2 py-1 bg-white rounded border border-surface-border font-mono font-bold text-coffee"
                />
                <span className="font-mono text-coffee-faint">min</span>
              </div>
            </div>

            <div className="bg-canvas p-3 rounded-xl border border-surface-border space-y-1">
              <span className="font-bold text-coffee block">🌴 Descanso Longo:</span>
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  min={5}
                  max={60}
                  value={longBreakMin}
                  onChange={(e) => setLongBreakMin(Number(e.target.value))}
                  className="w-full px-2 py-1 bg-white rounded border border-surface-border font-mono font-bold text-coffee"
                />
                <span className="font-mono text-coffee-faint">min</span>
              </div>
            </div>

            <div className="col-span-1 sm:col-span-3 flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsConfigOpen(false)}
                className="btn-secondary-tactile px-3 py-1.5 rounded-lg text-xs font-bold"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="btn-tactile px-4 py-1.5 rounded-lg text-xs font-bold"
              >
                Salvar Regra
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
