'use client';

import React, { useState, useEffect, useRef } from 'react';
import { StudyTask } from '@/types';
import {
  Play,
  Pause,
  RotateCcw,
  CheckCircle2,
  FastForward,
  Sparkles,
  BookOpen,
  Code2,
  Flame,
  Settings2,
  Layers,
} from 'lucide-react';

interface TimerBlocosProps {
  tasks: StudyTask[];
  initialMinutes?: number[];
  onBlockCompleted: (minutesStudied: number, label: string, taskId?: string, taskTitle?: string) => void;
  onUpdateTimerConfig: (minutes: number[]) => void;
}

interface StepConfig {
  name: string;
  defaultMinutes: number;
  icon: any;
  description: string;
}

const DEFAULT_STEPS: StepConfig[] = [
  {
    name: '1. 🎥 Vídeo / Aula',
    defaultMinutes: 10,
    icon: BookOpen,
    description: 'Assistir ao conteúdo focado da aula sem interrupções.',
  },
  {
    name: '2. 🧠 Fundamento & Analogia Java',
    defaultMinutes: 5,
    icon: Sparkles,
    description: 'Resumo mental e comparação com conceitos Java/Spring.',
  },
  {
    name: '3. 💻 Mão na Massa',
    defaultMinutes: 10,
    icon: Code2,
    description: 'Digitar o código e aplicar no projeto real.',
  },
  {
    name: '4. 🚀 Desafio / Fixação',
    defaultMinutes: 5,
    icon: Flame,
    description: 'Resolver o exercício e validar o funcionamento sem olhar o gabarito.',
  },
];

export function TimerBlocos({
  tasks,
  initialMinutes = [10, 5, 10, 5],
  onBlockCompleted,
  onUpdateTimerConfig,
}: TimerBlocosProps) {
  // Configuração de tempos customizados em minutos [10, 5, 10, 5]
  const [customMinutes, setCustomMinutes] = useState<number[]>(initialMinutes);
  const [isEditingTimes, setIsEditingTimes] = useState(false);

  // Seleção da Aula vinculada ao Timer
  const defaultTask =
    tasks.find((t) => t.status === 'in_progress') ||
    tasks.find((t) => t.status === 'pending');
  const [selectedTaskId, setSelectedTaskId] = useState<string>(defaultTask?.id || '');

  // Estado do Timer
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [secondsRemaining, setSecondsRemaining] = useState((initialMinutes[0] || 10) * 60);

  // Controle de timestamp absoluto para imunidade a bloqueio de tela no celular
  const endTimestampRef = useRef<number | null>(null);
  const timerIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Sincroniza initialMinutes caso mude externamente
  useEffect(() => {
    if (initialMinutes && initialMinutes.length === 4) {
      setCustomMinutes(initialMinutes);
    }
  }, [initialMinutes]);

  // Atualiza segundos restantes quando muda a configuração ou passo
  useEffect(() => {
    if (!isRunning) {
      setSecondsRemaining((customMinutes[currentStepIndex] || 10) * 60);
    }
  }, [currentStepIndex, customMinutes]);

  const selectedTaskObj = tasks.find((t) => t.id === selectedTaskId);

  // Loop do Cronômetro com cálculo por timestamp
  useEffect(() => {
    if (isRunning) {
      endTimestampRef.current = Date.now() + secondsRemaining * 1000;

      timerIntervalRef.current = setInterval(() => {
        if (!endTimestampRef.current) return;

        const now = Date.now();
        const diffMs = endTimestampRef.current - now;
        const remainingSec = Math.max(0, Math.ceil(diffMs / 1000));

        setSecondsRemaining(remainingSec);

        // Quando o passo chega a zero
        if (remainingSec <= 0) {
          clearInterval(timerIntervalRef.current!);
          setIsRunning(false);
          playBeep();

          if (currentStepIndex === DEFAULT_STEPS.length - 1) {
            const totalMinutes = customMinutes.reduce((a, b) => a + b, 0);
            onBlockCompleted(
              totalMinutes,
              'Bloco de Estudo Pomodoro Concluído',
              selectedTaskObj?.id,
              selectedTaskObj?.title
            );
            alert('🎉 Parabéns! Bloco de Estudo concluído com sucesso e vinculado à sua aula!');
            setCurrentStepIndex(0);
          } else {
            setCurrentStepIndex((prev) => prev + 1);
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
  }, [isRunning, currentStepIndex, customMinutes, onBlockCompleted, selectedTaskObj]);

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
      osc.stop(audioCtx.currentTime + 0.35);
    } catch {
      // Ignora erro de autoplay
    }
  };

  const handleStart = () => setIsRunning(true);
  const handlePause = () => setIsRunning(false);

  const handleReset = () => {
    setIsRunning(false);
    setSecondsRemaining((customMinutes[currentStepIndex] || 10) * 60);
  };

  const handleNextStep = () => {
    setIsRunning(false);
    if (currentStepIndex < DEFAULT_STEPS.length - 1) {
      setCurrentStepIndex((prev) => prev + 1);
    } else {
      setCurrentStepIndex(0);
    }
  };

  const handleFinishBlockNow = () => {
    setIsRunning(false);
    const totalMinutes = customMinutes.reduce((a, b) => a + b, 0);
    onBlockCompleted(
      totalMinutes,
      'Bloco de Estudo Concluído',
      selectedTaskObj?.id,
      selectedTaskObj?.title
    );
    setCurrentStepIndex(0);
  };

  const handleSaveTimes = () => {
    setIsEditingTimes(false);
    onUpdateTimerConfig(customMinutes);
  };

  const minutes = Math.floor(secondsRemaining / 60);
  const seconds = secondsRemaining % 60;
  const timeFormatted = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;

  const currentStep = DEFAULT_STEPS[currentStepIndex];
  const StepIcon = currentStep.icon;
  const totalBlockMinutes = customMinutes.reduce((a, b) => a + b, 0);

  return (
    <div className="space-y-6">
      {/* =========================================================================
          SELEÇÃO DA AULA VINCULADA AO TIMER
          ========================================================================= */}
      <div className="bg-card rounded-2xl p-4 border border-surface-border shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Layers className="w-5 h-5 text-terracotta flex-shrink-0" />
          <div className="min-w-0">
            <span className="text-[10px] font-bold text-coffee-muted uppercase tracking-wider block">
              Vincular Estudo a uma Aula:
            </span>
            <span className="text-xs sm:text-sm font-bold text-coffee truncate block">
              {selectedTaskObj ? selectedTaskObj.title : 'Nenhuma aula selecionada'}
            </span>
          </div>
        </div>

        <select
          value={selectedTaskId}
          onChange={(e) => setSelectedTaskId(e.target.value)}
          className="px-3 py-1.5 bg-canvas rounded-xl border border-surface-border font-medium text-xs text-coffee focus:border-terracotta focus:outline-none max-w-xs truncate"
        >
          <option value="">Sem vínculo específico</option>
          {tasks.map((t) => (
            <option key={t.id} value={t.id}>
              Mês {t.month} - {t.title} ({t.status === 'completed' ? '✓' : t.status === 'in_progress' ? '⏳' : '○'})
            </option>
          ))}
        </select>
      </div>

      {/* =========================================================================
          CARD PRINCIPAL DO CRONÔMETRO
          ========================================================================= */}
      <div className="bg-card rounded-2xl sm:rounded-3xl p-5 sm:p-7 border border-surface-border shadow-sm text-center relative overflow-hidden">
        {/* Topo do Timer */}
        <div className="flex items-center justify-between mb-4">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-muted border border-surface-border text-xs font-bold text-coffee">
            <StepIcon className="w-4 h-4 text-terracotta" />
            <span>Passo {currentStepIndex + 1} de 4: {currentStep.name}</span>
          </div>

          <button
            onClick={() => setIsEditingTimes(!isEditingTimes)}
            className="btn-secondary-tactile p-1.5 rounded-lg text-coffee-muted hover:text-coffee"
            title="Ajustar duração dos passos"
          >
            <Settings2 className="w-4 h-4" />
          </button>
        </div>

        {/* Display do Relógio */}
        <div className="my-6">
          <div className="text-6xl sm:text-7xl lg:text-8xl font-black text-coffee font-mono tabular-nums tracking-tighter drop-shadow-xs">
            {timeFormatted}
          </div>
          <p className="text-xs sm:text-sm text-coffee-muted font-medium mt-2 max-w-sm mx-auto">
            {currentStep.description}
          </p>
        </div>

        {/* Botões de Ação Táteis */}
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          {!isRunning ? (
            <button
              onClick={handleStart}
              className="btn-tactile px-6 sm:px-8 py-3 rounded-2xl text-sm sm:text-base font-extrabold flex items-center gap-2"
            >
              <Play className="w-5 h-5 fill-current" />
              Iniciar Passo
            </button>
          ) : (
            <button
              onClick={handlePause}
              className="btn-tactile px-6 sm:px-8 py-3 rounded-2xl text-sm sm:text-base font-extrabold flex items-center gap-2 bg-[#8E3608]"
            >
              <Pause className="w-5 h-5 fill-current" />
              Pausar
            </button>
          )}

          <button
            onClick={handleReset}
            className="btn-secondary-tactile px-4 py-3 rounded-2xl text-xs sm:text-sm font-bold flex items-center gap-1.5"
            title="Reiniciar passo atual"
          >
            <RotateCcw className="w-4 h-4" />
            Reiniciar
          </button>

          <button
            onClick={handleNextStep}
            className="btn-secondary-tactile px-4 py-3 rounded-2xl text-xs sm:text-sm font-bold flex items-center gap-1.5"
            title="Pular para a próxima etapa"
          >
            <FastForward className="w-4 h-4" />
            Próximo
          </button>

          <button
            onClick={handleFinishBlockNow}
            className="btn-secondary-tactile px-4 py-3 rounded-2xl text-xs sm:text-sm font-bold text-emerald-800 border-emerald-300 bg-emerald-50 hover:border-emerald-500 flex items-center gap-1.5"
            title="Concluir o bloco inteiro e somar os minutos na aula e no dia"
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            Concluir Bloco (+{totalBlockMinutes}m)
          </button>
        </div>

        {/* Indicador Visual das 4 Etapas com tempos reais */}
        <div className="grid grid-cols-4 gap-2 mt-8 pt-6 border-t border-surface-border">
          {DEFAULT_STEPS.map((step, idx) => {
            const isCurrent = idx === currentStepIndex;
            const isPassed = idx < currentStepIndex;

            return (
              <div
                key={idx}
                onClick={() => {
                  if (!isRunning) setCurrentStepIndex(idx);
                }}
                className={`p-2 sm:p-3 rounded-xl border text-center transition-all cursor-pointer ${
                  isCurrent
                    ? 'bg-terracotta/10 border-terracotta text-terracotta font-extrabold shadow-xs'
                    : isPassed
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-canvas border-surface-border text-coffee-faint'
                }`}
              >
                <div className="text-[10px] sm:text-xs font-mono font-bold">
                  {customMinutes[idx]} min
                </div>
                <div className="text-[9px] sm:text-[11px] font-semibold truncate mt-0.5">
                  {step.name.split(' ')[1] || step.name}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* =========================================================================
          PAINEL DE EDIÇÃO DE TEMPOS CUSTOMIZADOS
          ========================================================================= */}
      {isEditingTimes && (
        <div className="bg-card rounded-2xl p-5 border border-surface-border shadow-sm space-y-4 animate-fade-in">
          <h3 className="text-sm font-bold text-coffee flex items-center gap-2">
            <Settings2 className="w-4 h-4 text-terracotta" />
            Customizar Duração das Etapas (em Minutos):
          </h3>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            {DEFAULT_STEPS.map((step, idx) => (
              <div key={idx} className="bg-canvas p-3 rounded-xl border border-surface-border space-y-1">
                <span className="font-bold text-coffee block truncate">{step.name}</span>
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    min={1}
                    max={60}
                    value={customMinutes[idx]}
                    onChange={(e) => {
                      const val = Math.max(1, Number(e.target.value));
                      const newArr = [...customMinutes];
                      newArr[idx] = val;
                      setCustomMinutes(newArr);
                    }}
                    className="w-full px-2 py-1 bg-white rounded border border-surface-border font-mono font-bold text-coffee"
                  />
                  <span className="font-mono text-coffee-faint">min</span>
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-end">
            <button
              onClick={handleSaveTimes}
              className="btn-tactile px-4 py-1.5 rounded-lg text-xs font-bold"
            >
              Salvar Tempos
            </button>
          </div>
        </div>
      )}

      {/* Card Informativo com Valores Reais (Correção: usa customMinutes reais) */}
      <div className="bg-surface-muted rounded-2xl p-4 border border-surface-border text-xs text-coffee-muted space-y-1">
        <strong className="block text-coffee font-bold">💡 Estrutura Atual do seu Bloco ({totalBlockMinutes} min):</strong>
        <p>
          Vídeo ({customMinutes[0]}m) ➔ Fundamento Java ({customMinutes[1]}m) ➔ Mão na massa ({customMinutes[2]}m) ➔ Desafio ({customMinutes[3]}m).
          Ao concluir, o tempo é automaticamente registrado no seu histórico e somado na aula selecionada.
        </p>
      </div>
    </div>
  );
}
