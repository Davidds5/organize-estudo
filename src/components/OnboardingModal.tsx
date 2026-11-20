'use client';

import React, { useState } from 'react';
import { X, Calendar, Clock, BookOpen, PenTool, BarChart3, ChevronRight, ChevronLeft, Check } from 'lucide-react';

interface OnboardingModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface StepContent {
  title: string;
  subtitle: string;
  description: string;
  icon: React.ElementType;
}

const steps: StepContent[] = [
  {
    title: 'Planejar o dia na Agenda',
    subtitle: 'Passo 1 de 5',
    description: 'Defina suas metas diárias de estudo, agende aulas do cronograma ou crie atividades livres para manter o ritmo sem improvisos.',
    icon: Calendar,
  },
  {
    title: 'Estudar com Pomodoro',
    subtitle: 'Passo 2 de 5',
    description: 'Inicie blocos de foco de 30 minutos vinculados diretamente à aula atual. O tempo dedicado é somado automaticamente à aula e ao seu histórico.',
    icon: Clock,
  },
  {
    title: 'Lançar horas sem timer',
    subtitle: 'Passo 3 de 5',
    description: 'Estudou em projetos práticos, aulas gravadas ou leitura de documentação? Lance suas horas manualmente sem precisar ligar o cronômetro.',
    icon: PenTool,
  },
  {
    title: 'Anotar o que fez',
    subtitle: 'Passo 4 de 5',
    description: 'Use o Caderno de Foco e os registros diários para documentar o código desenvolvido, dúvidas resolvidas e conceitos consolidados.',
    icon: BookOpen,
  },
  {
    title: 'Acompanhar seu progresso',
    subtitle: 'Passo 5 de 5',
    description: 'Acompanhe o placar dos 180 dias de estudo efetivo, sua sequência de dias consecutivos e os gráficos comparativos da sua jornada.',
    icon: BarChart3,
  },
];

export function OnboardingModal({ isOpen, onClose }: OnboardingModalProps) {
  const [currentStep, setCurrentStep] = useState(0);

  if (!isOpen) return null;

  const step = steps[currentStep];
  const Icon = step.icon;
  const isLast = currentStep === steps.length - 1;

  const handleNext = () => {
    if (isLast) {
      onClose();
    } else {
      setCurrentStep((prev) => prev + 1);
    }
  };

  const handlePrev = () => {
    if (currentStep > 0) {
      setCurrentStep((prev) => prev - 1);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-modal-title"
      className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-modal-backdrop"
    >
      <div className="bg-card w-full max-w-lg rounded-3xl border border-surface-border shadow-2xl p-6 sm:p-7 space-y-6 relative animate-modal-card">
        {/* Botão de Fechar Rápido */}
        <button
          onClick={onClose}
          type="button"
          aria-label="Fechar tutorial"
          className="absolute top-5 right-5 text-coffee-faint hover:text-coffee p-1 rounded-lg transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Indicador de Passos */}
        <div className="flex items-center gap-1.5 pt-1">
          {steps.map((_, idx) => (
            <div
              key={idx}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                idx === currentStep
                  ? 'w-8 bg-terracotta'
                  : idx < currentStep
                  ? 'w-3 bg-terracotta/40'
                  : 'w-3 bg-surface-border'
              }`}
            />
          ))}
        </div>

        {/* Conteúdo do Passo */}
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-terracotta/10 border border-terracotta/20 text-terracotta flex items-center justify-center shrink-0">
            <Icon className="w-6 h-6 stroke-[2]" />
          </div>

          <div className="space-y-1 flex-1">
            <span className="text-[11px] font-bold text-coffee-muted uppercase tracking-wider block">
              {step.subtitle}
            </span>
            <h2 id="onboarding-modal-title" className="text-lg sm:text-xl font-bold text-coffee">
              {step.title}
            </h2>
            <p className="text-xs sm:text-sm text-coffee-muted leading-relaxed pt-1">
              {step.description}
            </p>
          </div>
        </div>

        {/* Rodapé com Navegação */}
        <div className="pt-2 border-t border-surface-border flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            className="text-xs font-semibold text-coffee-faint hover:text-coffee transition-colors py-2 px-1"
          >
            Pular tutorial
          </button>

          <div className="flex items-center gap-2">
            {currentStep > 0 && (
              <button
                type="button"
                onClick={handlePrev}
                className="btn-secondary-tactile px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Anterior</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleNext}
              className="btn-tactile px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5"
            >
              <span>{isLast ? 'Entendi, começar' : 'Próximo'}</span>
              {isLast ? <Check className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

