'use client';

import React, { useState, useEffect, useRef } from 'react';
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
} from 'lucide-react';

interface TimerBlocosProps {
  onBlockCompleted: (minutesStudied: number, label: string) => void;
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

export function TimerBlocos({ onBlockCompleted }: TimerBlocosProps) {
  // Configuração de tempos customizados em minutos [10, 5, 10, 5]
  const [customMinutes, setCustomMinutes] = useState<number[]>([10, 5, 10, 5]);
  const [isEditingTimes, setIsEditingTimes] = useState(false);

  // Estado do Timer
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [secondsRemaining, setSecondsRemaining] = useState(customMinutes[0] * 60);

  // Controle de timestamp absoluto para imunidade a bloqueio de tela no celular
  const endTimestampRef = useRef<number | null>(null);
  const timerIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Atualiza segundos restantes quando muda a configuração ou passo
  useEffect(() => {
    if (!isRunning) {
      setSecondsRemaining(customMinutes[currentStepIndex] * 60);
    }
  }, [currentStepIndex, customMinutes]);

  // Loop do Cronômetro com cálculo por timestamp
  useEffect(() => {
    if (isRunning) {
      // Define quando o timer deve terminar com base no tempo restante atual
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

          // Toca bip sonoro usando Web Audio API nativa
          playBeep();

          // Se for o último passo, o bloco de 30m está completo!
          if (currentStepIndex === DEFAULT_STEPS.length - 1) {
            const totalMinutes = customMinutes.reduce((a, b) => a + b, 0);
            onBlockCompleted(totalMinutes, 'Bloco de 30m Concluído');
            alert('🎉 Parabéns! Bloco de Estudo de 30 minutos concluído com sucesso!');
            setCurrentStepIndex(0);
          } else {
            // Avança para o próximo passo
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
  }, [isRunning, currentStepIndex, customMinutes, onBlockCompleted]);

  // Função para tocar som de conclusão
  const playBeep = () => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.frequency.setValueAtTime(587.33, audioCtx.currentTime); // D5
      gain.gain.setValueAtTime(0.2, audioCtx.currentTime);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.35);
    } catch {
      // Navegadores que bloqueiam áudio sem interação prévia
    }
  };

  const handleStart = () => {
    setIsRunning(true);
  };

  const handlePause = () => {
    setIsRunning(false);
  };

  const handleReset = () => {
    setIsRunning(false);
    setSecondsRemaining(customMinutes[currentStepIndex] * 60);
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
    onBlockCompleted(totalMinutes, 'Bloco de 30m Concluído');
    setCurrentStepIndex(0);
  };

  // Formatação de minutos e segundos
  const minutes = Math.floor(secondsRemaining / 60);
  const seconds = secondsRemaining % 60;
  const timeFormatted = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;

  const currentStep = DEFAULT_STEPS[currentStepIndex];
  const StepIcon = currentStep.icon;

  const totalBlockMinutes = customMinutes.reduce((a, b) => a + b, 0);

  return (
    <div className="space-y-6">
      {/* =========================================================================
          CARD PRINCIPAL DO CRONÔMETRO POMODORO CLOVIN TÁTIL
          ========================================================================= */}
      <div className="bg-card rounded-2xl sm:rounded-3xl p-5 sm:p-7 border border-surface-border shadow-sm text-center relative overflow-hidden">
        {/* Topo do Timer: Etapa e Botão de Customizar Tempos */}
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

        {/* Display do Relógio (Fonte Tabular Gigante) */}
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
              Iniciar Bloco
            </button>
          ) : (
            <button
              onClick={handlePause}
              className="btn-tactile px-6 sm:px-8 py-3 rounded-2xl text-sm sm:text-base font-extrabold flex items-center gap-2 bg-[#A25265]"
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
            title="Concluir o bloco inteiro e somar 30m no dia"
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            Concluir Bloco (+{totalBlockMinutes}m)
          </button>
        </div>

        {/* Indicador Visual das 4 Etapas */}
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
              onClick={() => setIsEditingTimes(false)}
              className="btn-tactile px-4 py-1.5 rounded-lg text-xs font-bold"
            >
              Salvar Ajustes
            </button>
          </div>
        </div>
      )}

      {/* Regra de Ouro dos Blocos */}
      <div className="bg-surface-muted rounded-2xl p-4 border border-surface-border text-xs text-coffee-muted space-y-1">
        <strong className="block text-coffee font-bold">💡 Por que a Metodologia em Blocos de 30 minutos?</strong>
        <p>
          Dividir o estudo em <strong>Vídeo (10m) ➔ Fundamento Java (5m) ➔ Mão na massa (10m) ➔ Desafio (5m)</strong> impede que você caia no "tutorial hell" (ficar só assistindo passivamente) e garante retenção na memória profunda.
        </p>
      </div>
    </div>
  );
}

