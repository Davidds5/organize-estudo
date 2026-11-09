'use client';

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  Play,
  Pause,
  RotateCcw,
  FastForward,
  CheckCircle2,
  Minimize2,
  Sparkles,
  Coffee,
  Moon,
  Sun,
  ShieldAlert,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { PomodoroPreferences, WALLPAPER_PRESETS } from '@/utils/pomodoroStorage';
import { RelogioFlipLandscape } from './RelogioFlipLandscape';

export type PomodoroMode = 'focus' | 'shortBreak' | 'longBreak';

export function cleanupModoFocoClass() {
  if (typeof document !== 'undefined') {
    document.documentElement.classList.remove('modo-foco-open');
    document.body.classList.remove('modo-foco-open');
    document.body.style.overflow = '';
  }
}

class ModoFocoErrorBoundary extends React.Component<
  { children: React.ReactNode; onResetClass: () => void },
  { hasError: boolean }
> {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: any) {
    console.error('Erro no Modo Foco Fullscreen:', error);
    this.props.onResetClass();
  }

  render() {
    if (this.state.hasError) {
      return null;
    }
    return this.props.children;
  }
}

interface ModoFocoFullscreenProps {
  isOpen: boolean;
  onClose: () => void;
  mode: PomodoroMode;
  timeFormatted: string;
  progressPercent: number;
  secondsRemaining?: number;
  totalSeconds?: number;
  isRunning: boolean;
  status?: 'idle' | 'running' | 'paused';
  cyclesCompleted: number;
  focusMin: number;
  selectedTaskTitle?: string;
  prefs: PomodoroPreferences;
  customWallpaperUrl: string | null;
  onStart: () => void;
  onPause: () => void;
  onReset: () => void;
  onSkip: () => void;
  onFinishFocus: () => void;
  onToggleOled: () => void;
  onToggleSound: () => void;
  onToggleFlipTheme?: () => void;
}

export function ModoFocoFullscreen({
  isOpen,
  onClose,
  mode,
  timeFormatted,
  progressPercent,
  secondsRemaining,
  totalSeconds,
  isRunning,
  status,
  cyclesCompleted,
  focusMin,
  selectedTaskTitle,
  prefs,
  customWallpaperUrl,
  onStart,
  onPause,
  onReset,
  onSkip,
  onFinishFocus,
  onToggleOled,
  onToggleSound,
  onToggleFlipTheme,
}: ModoFocoFullscreenProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);

  useEffect(() => {
    setMounted(true);
  }, []);
  const [wakeLockSupported, setWakeLockSupported] = useState(true);
  const [isLandscape, setIsLandscape] = useState(false);
  const wakeLockRef = useRef<any>(null);
  const inactivityTimerRef = useRef<NodeJS.Timeout | null>(null);

  const isPaused =
    status === 'paused' ||
    (!isRunning &&
      typeof secondsRemaining === 'number' &&
      typeof totalSeconds === 'number' &&
      secondsRemaining < totalSeconds &&
      secondsRemaining > 0);

  const [minutesStr, secondsStr] = (timeFormatted || '00:00').split(':');

  // Monitora orientação em tempo real via matchMedia sem travar nada
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mql = window.matchMedia('(orientation: landscape)');
    setIsLandscape(mql.matches);

    const handleOrientationChange = (e: MediaQueryListEvent) => {
      setIsLandscape(e.matches);
    };

    if ('addEventListener' in mql) {
      mql.addEventListener('change', handleOrientationChange);
    } else {
      (mql as any).addListener(handleOrientationChange);
    }

    return () => {
      if ('removeEventListener' in mql) {
        mql.removeEventListener('change', handleOrientationChange);
      } else {
        (mql as any).removeListener(handleOrientationChange);
      }
    };
  }, []);

  // Solicitar Wake Lock para manter a tela acesa
  const requestWakeLock = useCallback(async () => {
    if (typeof window === 'undefined' || !('wakeLock' in navigator)) {
      setWakeLockSupported(false);
      return;
    }
    try {
      const lock = await (navigator as any).wakeLock.request('screen');
      wakeLockRef.current = lock;
    } catch {
      // Ignora restrição
    }
  }, []);

  const releaseWakeLock = useCallback(() => {
    if (wakeLockRef.current) {
      try {
        wakeLockRef.current.release();
      } catch {
        // Silêncio
      }
      wakeLockRef.current = null;
    }
  }, []);

  // Gerencia Wake Lock de acordo com o estado do timer
  useEffect(() => {
    if (isOpen && isRunning) {
      requestWakeLock();
    } else {
      releaseWakeLock();
    }

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && isOpen && isRunning) {
        requestWakeLock();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      releaseWakeLock();
    };
  }, [isOpen, isRunning, requestWakeLock, releaseWakeLock]);

  const handleSafeClose = useCallback(() => {
    cleanupModoFocoClass();
    if (typeof document !== 'undefined' && document.fullscreenElement) {
      try {
        const exit = document.exitFullscreen || (document as any).webkitExitFullscreen;
        if (exit) exit.call(document).catch(() => {});
      } catch {
        // Silêncio
      }
    }
    onClose();
  }, [onClose]);

  // Bloqueio de rolagem da página e ocultação total de cabeçalhos / menus quando em tela cheia
  useEffect(() => {
    if (isOpen) {
      if (typeof window !== 'undefined') {
        window.scrollTo(0, 0);
      }
      const origOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      document.documentElement.classList.add('modo-foco-open');
      document.body.classList.add('modo-foco-open');

      const handleRouteChangeOrUnload = () => {
        cleanupModoFocoClass();
      };

      window.addEventListener('popstate', handleRouteChangeOrUnload);
      window.addEventListener('beforeunload', handleRouteChangeOrUnload);

      return () => {
        window.removeEventListener('popstate', handleRouteChangeOrUnload);
        window.removeEventListener('beforeunload', handleRouteChangeOrUnload);
        document.body.style.overflow = origOverflow;
        cleanupModoFocoClass();
      };
    } else {
      cleanupModoFocoClass();
    }
  }, [isOpen]);

  // Cleanup adicional na desmontagem do componente
  useEffect(() => {
    return () => {
      cleanupModoFocoClass();
    };
  }, []);

  // Fullscreen API nativo com fallback suave para overlay
  useEffect(() => {
    if (isOpen) {
      try {
        if (containerRef.current && !document.fullscreenElement) {
          const req =
            containerRef.current.requestFullscreen ||
            (containerRef.current as any).webkitRequestFullscreen;
          if (req) {
            req.call(containerRef.current).catch(() => {});
          }
        }
      } catch {
        // Fallback overlay
      }
    } else {
      if (document.fullscreenElement) {
        try {
          const exit = document.exitFullscreen || (document as any).webkitExitFullscreen;
          if (exit) exit.call(document).catch(() => {});
        } catch {
          // Silêncio
        }
      }
      try {
        if (typeof window !== 'undefined' && screen.orientation && 'unlock' in screen.orientation) {
          (screen.orientation as any).unlock?.();
        }
      } catch {
        // Silêncio
      }
    }

    return () => {
      try {
        if (typeof window !== 'undefined' && screen.orientation && 'unlock' in screen.orientation) {
          (screen.orientation as any).unlock?.();
        }
      } catch {
        // Silêncio
      }
    };
  }, [isOpen]);

  // Timer de inatividade: esmaece controles após 3s para deixar SÓ O CRONÔMETRO na tela
  const resetInactivityTimer = useCallback(() => {
    setControlsVisible(true);
    if (inactivityTimerRef.current) {
      clearTimeout(inactivityTimerRef.current);
    }

    if (isRunning) {
      inactivityTimerRef.current = setTimeout(() => {
        setControlsVisible(false);
      }, 3000);
    }
  }, [isRunning]);

  useEffect(() => {
    if (isOpen) {
      resetInactivityTimer();
    }
    return () => {
      if (inactivityTimerRef.current) clearTimeout(inactivityTimerRef.current);
    };
  }, [isOpen, isRunning, resetInactivityTimer]);

  // Teclas de atalho (F = alternar fullscreen, Esc = sair, Espaço = iniciar/pausar)
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }

      if (e.key === 'Escape') {
        e.preventDefault();
        handleSafeClose();
      } else if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        handleSafeClose();
      } else if (e.key === ' ') {
        e.preventDefault();
        if (isRunning) onPause();
        else onStart();
        resetInactivityTimer();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isRunning, onClose, onStart, onPause, resetInactivityTimer]);

  // Geração dos 60 marcadores (tiques) ao redor do mostrador do relógio
  const dialTicks = useMemo(() => {
    const ticks = [];
    const center = 180;
    const rOut = 158;
    const count = 60;

    for (let i = 0; i < count; i++) {
      const isMajor = i % 5 === 0;
      const length = isMajor ? 13 : 7;
      const rIn = rOut - length;
      const angleDeg = i * 6 - 90;
      const angleRad = (angleDeg * Math.PI) / 180;

      const x1 = center + rIn * Math.cos(angleRad);
      const y1 = center + rIn * Math.sin(angleRad);
      const x2 = center + rOut * Math.cos(angleRad);
      const y2 = center + rOut * Math.sin(angleRad);

      ticks.push({
        index: i,
        isMajor,
        x1,
        y1,
        x2,
        y2,
        angleDeg: i * 6,
      });
    }
    return ticks;
  }, []);

  if (!mounted || !isOpen) return null;

  // VISUALIZAÇÃO EM PAISAGEM: Relógio Flip mecânico de tela cheia
  // Retrato continua exatamente como está abaixo
  if (isLandscape) {
    return createPortal(
      <ModoFocoErrorBoundary onResetClass={cleanupModoFocoClass}>
        <RelogioFlipLandscape
          mode={mode}
          secondsRemaining={secondsRemaining || 0}
          totalSeconds={totalSeconds}
          isRunning={isRunning}
          isPaused={isPaused}
          cyclesCompleted={cyclesCompleted}
          focusMin={focusMin}
          selectedTaskTitle={selectedTaskTitle}
          prefs={prefs}
          customWallpaperUrl={customWallpaperUrl}
          onStart={onStart}
          onPause={onPause}
          onReset={onReset}
          onSkip={onSkip}
          onFinishFocus={onFinishFocus}
          onToggleSound={onToggleSound}
          onToggleTheme={onToggleFlipTheme || (() => {})}
          onClose={handleSafeClose}
        />
      </ModoFocoErrorBoundary>,
      document.body
    );
  }

  // Background style
  const activePreset = WALLPAPER_PRESETS.find((p) => p.id === prefs.wallpaperId);
  const isCustom = prefs.wallpaperId === 'custom' && !!customWallpaperUrl;
  const isOled = prefs.darkModeOled;

  let bgInlineStyle: React.CSSProperties = {};
  if (!isOled) {
    if (isCustom) {
      bgInlineStyle = {
        backgroundImage: `url(${customWallpaperUrl})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      };
    } else if (activePreset) {
      bgInlineStyle = {
        background: activePreset.cssBackground,
      };
    }
  }

  // Raio do anel de progresso Pomodoro
  const circleRadius = 138;
  const strokeWidth = 7;
  const circumference = 2 * Math.PI * circleRadius;
  const strokeDashoffset = circumference - (progressPercent / 100) * circumference;

  // Coordenadas da cabeça luminosa que percorre a ponta do progresso
  const progressAngleDeg = (progressPercent / 100) * 360 - 90;
  const progressAngleRad = (progressAngleDeg * Math.PI) / 180;
  const headX = 180 + circleRadius * Math.cos(progressAngleRad);
  const headY = 180 + circleRadius * Math.sin(progressAngleRad);

  return createPortal(
    <ModoFocoErrorBoundary onResetClass={cleanupModoFocoClass}>
      <div
        ref={containerRef}
        data-modo-foco-root="true"
        onMouseMove={resetInactivityTimer}
        onTouchStart={resetInactivityTimer}
        onClick={() => {
          if (!controlsVisible) {
            setControlsVisible(true);
          }
        }}
        data-orientation="portrait"
        className={`fixed inset-0 top-0 left-0 right-0 bottom-0 z-[999999] min-h-[100dvh] h-[100dvh] w-screen w-[100dvw] select-none flex flex-col items-center justify-center motion-reduce:transition-none transition-colors duration-500 overflow-hidden pl-[env(safe-area-inset-left,0px)] pr-[env(safe-area-inset-right,0px)] ${
          isOled ? 'bg-[#050403] text-white' : 'bg-[#F6F4F0] text-coffee'
        }`}
        style={bgInlineStyle}
      >
      {/* Camada de Overlay de Fundo */}
      {!isOled && (
        <div
          className={`absolute inset-0 pointer-events-none transition-all duration-300 ${
            prefs.wallpaperOverlay === 'dark' ? 'bg-black' : 'bg-[#F6F4F0]'
          }`}
          style={{
            opacity: Math.max(0.15, prefs.wallpaperOpacity / 100),
            backdropFilter: prefs.wallpaperBlur > 0 ? `blur(${prefs.wallpaperBlur}px)` : 'none',
            WebkitBackdropFilter: prefs.wallpaperBlur > 0 ? `blur(${prefs.wallpaperBlur}px)` : 'none',
          }}
        />
      )}

      {/* =====================================================================
          1. HUD SUPERIOR FLUTUANTE (Auto-esmaece para deixar SÓ O RELÓGIO)
          ===================================================================== */}
      <header
        className={`fixed top-0 left-0 right-0 z-30 px-4 sm:px-8 pt-3 sm:pt-4 transition-all duration-500 pointer-events-auto ${
          controlsVisible
            ? 'opacity-100 translate-y-0'
            : 'opacity-0 -translate-y-4 pointer-events-none'
        }`}
      >
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-3">
          {/* Badge de Modo */}
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs sm:text-sm font-extrabold shadow-xs transition-all ${
                isOled
                  ? mode === 'focus'
                    ? 'bg-amber-500/20 text-[#FFAE34] border border-amber-500/40'
                    : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                  : mode === 'focus'
                  ? 'bg-[#8E3608] text-white'
                  : mode === 'shortBreak'
                  ? 'bg-emerald-700 text-white'
                  : 'bg-[#6D2808] text-white'
              }`}
            >
              {mode === 'focus' ? (
                <>
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Foco ({focusMin}m)</span>
                </>
              ) : (
                <>
                  <Coffee className="w-3.5 h-3.5" />
                  <span>Descanso</span>
                </>
              )}
            </span>

            {/* Nome da aula em foco com contraste alto (WCAG AA >= 4.5:1) */}
            {mode === 'focus' && selectedTaskTitle && (
              <span
                className={`text-xs sm:text-sm font-bold truncate max-w-[160px] sm:max-w-xs md:max-w-md ${
                  isOled ? 'text-white' : 'text-[#1F140E]'
                }`}
                title={selectedTaskTitle}
              >
                • {selectedTaskTitle}
              </span>
            )}
          </div>

          {/* Botões do Topo (Som, OLED, Fechar/Sair) */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Toggle Som */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                onToggleSound();
                resetInactivityTimer();
              }}
              className={`p-2 rounded-xl text-xs font-bold transition-all min-h-[42px] min-w-[42px] flex items-center justify-center cursor-pointer ${
                isOled
                  ? 'bg-white/10 hover:bg-white/20 text-white'
                  : 'btn-secondary-tactile text-coffee'
              }`}
              title={prefs.soundEnabled ? 'Silenciar tique' : 'Ativar som'}
              aria-label="Controle de Som do Pomodoro"
            >
              {prefs.soundEnabled && prefs.soundType !== 'silence' ? (
                <Volume2 className="w-4 h-4" />
              ) : (
                <VolumeX className="w-4 h-4 opacity-60" />
              )}
            </button>

            {/* Toggle OLED */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                onToggleOled();
                resetInactivityTimer();
              }}
              className={`p-2 rounded-xl text-xs font-bold transition-all min-h-[42px] min-w-[42px] flex items-center justify-center cursor-pointer ${
                isOled
                  ? 'bg-white/10 hover:bg-white/20 text-amber-300'
                  : 'btn-secondary-tactile text-coffee'
              }`}
              title={isOled ? 'Desativar modo OLED' : 'Ativar modo OLED'}
              aria-label="Alternar Modo OLED"
            >
              {isOled ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {/* Botão Sair */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleSafeClose();
              }}
              className={`p-2 rounded-xl text-xs font-bold transition-all min-h-[42px] min-w-[42px] flex items-center justify-center cursor-pointer ${
                isOled
                  ? 'bg-terracotta text-white hover:bg-terracotta/90'
                  : 'btn-secondary-tactile text-coffee'
              }`}
              title="Sair do Modo Foco (Esc ou F)"
              aria-label="Sair da tela cheia"
            >
              <Minimize2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* =====================================================================
          2. HERÓI CENTRAL: O RELÓGIO ANIMADO (100% CENTRALIZADO)
          Em Paisagem e Retrato, o cronômetro fica no centro absoluto da tela!
          ===================================================================== */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center w-full px-4 overflow-hidden">
        {/* Mostrador Redondo do Relógio com Animação de Varredura */}
        <div
          onClick={(e) => {
            e.stopPropagation();
            if (isRunning) onPause();
            else onStart();
            resetInactivityTimer();
          }}
          className="relative flex items-center justify-center cursor-pointer select-none group active:scale-[0.98] transition-transform duration-150"
          title={isRunning ? 'Clique no relógio para pausar' : 'Clique no relógio para iniciar'}
        >
          {/* SVG com o Mostrador Completo do Relógio */}
          <svg
            className="w-[260px] h-[260px] xs:w-[290px] xs:h-[290px] sm:w-[350px] sm:h-[350px] md:w-[390px] md:h-[390px] landscape:w-[190px] landscape:h-[190px] sm:landscape:w-[240px] sm:landscape:h-[240px] pointer-events-none drop-shadow-lg"
            viewBox="0 0 360 360"
          >
            <defs>
              {/* Gradiente do Anel de Progresso Pomodoro */}
              <linearGradient id="clockProgressGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color={mode === 'focus' ? '#FFAE34' : '#34D399'} />
                <stop offset="60%" stop-color={mode === 'focus' ? '#E26820' : '#10B981'} />
                <stop offset="100%" stop-color={mode === 'focus' ? '#C85A17' : '#047857'} />
              </linearGradient>

              {/* Sombra de Brilho Suave do Relógio */}
              <filter id="clockGlow" x="-20%" y="-20%" width="140%" height="140%">
                <feDropShadow dx="0" dy="2" stdDeviation="4" flood-color="#FFAE34" flood-opacity="0.45" />
              </filter>
            </defs>

            {/* Aro Externo Metálico/Tátil do Relógio */}
            <circle
              cx="180"
              cy="180"
              r="170"
              fill={isOled ? '#0A0705' : '#FFFFFF'}
              stroke={isOled ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.07)'}
              strokeWidth="2"
              className="transition-colors duration-500"
            />

            {/* Fundo interno do mostrador */}
            <circle
              cx="180"
              cy="180"
              r="158"
              fill={isOled ? '#050403' : '#FAF8F5'}
              stroke={isOled ? 'rgba(255, 255, 255, 0.04)' : 'rgba(0, 0, 0, 0.04)'}
              strokeWidth="1"
            />

            {/* 60 Marcadores (Tiques) do Relógio */}
            <g className="transition-opacity duration-300">
              {dialTicks.map((tick) => {
                const isPassed = (tick.angleDeg / 360) * 100 <= progressPercent;
                return (
                  <line
                    key={tick.index}
                    x1={tick.x1}
                    y1={tick.y1}
                    x2={tick.x2}
                    y2={tick.y2}
                    stroke={
                      isPassed
                        ? mode === 'focus'
                          ? '#FFAE34'
                          : '#10B981'
                        : isOled
                        ? tick.isMajor
                          ? 'rgba(255, 255, 255, 0.35)'
                          : 'rgba(255, 255, 255, 0.12)'
                        : tick.isMajor
                        ? 'rgba(40, 20, 10, 0.35)'
                        : 'rgba(40, 20, 10, 0.12)'
                    }
                    strokeWidth={tick.isMajor ? 2.6 : 1.2}
                    strokeLinecap="round"
                    className="transition-colors duration-300"
                  />
                );
              })}
            </g>

            {/* Trilha do Anel de Progresso Pomodoro */}
            <circle
              cx="180"
              cy="180"
              r={circleRadius}
              fill="none"
              stroke={isOled ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)'}
              strokeWidth={strokeWidth}
            />

            {/* Arco Preenchido de Progresso */}
            <circle
              cx="180"
              cy="180"
              r={circleRadius}
              fill="none"
              stroke="url(#clockProgressGrad)"
              strokeWidth={strokeWidth}
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
              transform="rotate(-90 180 180)"
              className="transition-all duration-500 ease-out"
            />

            {/* Cabeça Luminosa na ponta do arco de progresso e Pip Radial no aro externo */}
            {/* O CENTRO (raio < 135) FICA 100% LIMPO E LIVRE DE LINHAS, AGULHAS E PINOS */}
            {progressPercent > 0 && (
              <g className="transition-opacity duration-300">
                {/* Bead iluminado na ponta do arco de progresso */}
                <circle
                  cx={headX}
                  cy={headY}
                  r="6.5"
                  fill={mode === 'focus' ? (isOled ? '#FFAE34' : '#C85A17') : '#10B981'}
                  stroke={isOled ? '#FFFFFF' : '#FAF8F5'}
                  strokeWidth="2.5"
                  filter="url(#clockGlow)"
                />
                {/* Pip radial externo no aro (aponta para fora, do raio 144 ao raio 158) */}
                <line
                  x1={180 + 144 * Math.cos(progressAngleRad)}
                  y1={180 + 144 * Math.sin(progressAngleRad)}
                  x2={180 + 158 * Math.cos(progressAngleRad)}
                  y2={180 + 158 * Math.sin(progressAngleRad)}
                  stroke={mode === 'focus' ? (isOled ? '#FFAE34' : '#C85A17') : '#10B981'}
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  filter="url(#clockGlow)"
                />
              </g>
            )}
          </svg>

          {/* Números Tabulares no Centro do Mostrador (Centro 100% limpo sem ponteiros ou pinos) */}
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-3 pointer-events-none">
            <div
              className={`font-black font-mono tracking-tighter leading-none select-none transition-all duration-300 flex items-center justify-center ${
                isPaused ? 'opacity-85' : 'opacity-100'
              } ${
                isOled
                  ? mode === 'focus'
                    ? 'text-white drop-shadow-[0_4px_24px_rgba(255,174,52,0.25)]'
                    : 'text-emerald-400'
                  : mode === 'focus'
                  ? 'text-[#1F140E]'
                  : mode === 'shortBreak'
                  ? 'text-emerald-900'
                  : 'text-[#8E3608]'
              }`}
              style={{
                fontSize: 'clamp(2.5rem, 9.5vmin, 5.2rem)',
              }}
            >
              <span className="tabular-nums">{minutesStr || '00'}</span>
              <span className="inline-block mx-0.5 sm:mx-1 text-[0.8em] font-light opacity-60 self-center -translate-y-0.5">
                :
              </span>
              <span className="tabular-nums">{secondsStr || '00'}</span>
            </div>

            {/* Rótulo e Porcentagem Fixos sem Sobreposição */}
            <div className="mt-2.5 flex items-center justify-center gap-1.5 font-mono text-[10px] sm:text-xs font-bold tracking-wider">
              <span
                className={`px-3 py-1 rounded-full flex items-center gap-2 transition-all ${
                  isOled
                    ? isPaused
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                      : mode === 'focus'
                      ? 'bg-amber-500/20 text-amber-300'
                      : 'bg-emerald-500/20 text-emerald-300'
                    : isPaused
                    ? 'bg-amber-100 text-amber-900 border border-amber-300 shadow-2xs'
                    : mode === 'focus'
                    ? 'bg-terracotta/15 text-terracotta'
                    : 'bg-emerald-700/15 text-emerald-800'
                }`}
              >
                {isPaused ? (
                  <>
                    <span className="w-2 h-2 rounded-full bg-amber-500 inline-block shrink-0" />
                    <span>PAUSADO • {progressPercent}% CONCLUÍDO</span>
                  </>
                ) : isRunning ? (
                  <>
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse inline-block shrink-0" />
                    <span>{mode === 'focus' ? 'EM FOCO' : 'EM DESCANSO'} • {progressPercent}%</span>
                  </>
                ) : (
                  <span>{progressPercent}% CONCLUÍDO</span>
                )}
              </span>
            </div>
          </div>
        </div>

        {/* Dica discreta ao usuário quando os controles estão ocultos */}
        {!controlsVisible && (
          <p
            className={`mt-3 text-[11px] font-medium tracking-wide text-center transition-opacity duration-500 animate-pulse ${
              isOled ? 'text-white/40' : 'text-coffee-muted/60'
            }`}
          >
            Toque na tela para abrir os controles
          </p>
        )}

        {/* Alerta de Wake Lock não suportado (se aplicável) */}
        {!wakeLockSupported && controlsVisible && (
          <div className="mt-2 flex items-center gap-1.5 text-[11px] text-amber-500 font-semibold">
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>Dica: mantenha a tela ligada para não perder o ritmo.</span>
          </div>
        )}
      </main>

      {/* =====================================================================
          3. HUD INFERIOR FLUTUANTE (Auto-esmaece para deixar SÓ O RELÓGIO)
          ===================================================================== */}
      <footer
        className={`fixed bottom-0 left-0 right-0 z-30 px-4 sm:px-8 pb-3 sm:pb-5 transition-all duration-500 pointer-events-auto ${
          controlsVisible
            ? 'opacity-100 translate-y-0'
            : 'opacity-0 translate-y-4 pointer-events-none'
        }`}
      >
        <div className="max-w-md mx-auto flex flex-col items-center gap-2">
          {/* Barra Flutuante de Ações Táteis */}
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full p-2 rounded-2xl backdrop-blur-md flex items-center justify-between gap-1.5 sm:gap-2 shadow-tactile border ${
              isOled
                ? 'bg-[#140D08]/90 border-white/10'
                : 'bg-white/95 border-[#E6E2DC]'
            }`}
          >
            {/* Botão Iniciar / Pausar Principal */}
            {!isRunning ? (
              <button
                onClick={() => {
                  onStart();
                  resetInactivityTimer();
                }}
                className={`flex-1 py-3 px-3 sm:px-4 rounded-xl text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 min-h-[44px] cursor-pointer active:scale-98 transition-all ${
                  mode === 'focus'
                    ? 'btn-tactile text-white'
                    : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                }`}
              >
                <Play className="w-4 h-4 fill-current" />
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
                onClick={() => {
                  onPause();
                  resetInactivityTimer();
                }}
                className="flex-1 py-3 px-3 sm:px-4 rounded-xl text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 min-h-[44px] bg-[#8E3608] text-white shadow-tactile active:scale-98 transition-all cursor-pointer"
              >
                <Pause className="w-4 h-4 fill-current" />
                <span>Pausar</span>
              </button>
            )}

            {/* Reiniciar */}
            <button
              onClick={() => {
                onReset();
                resetInactivityTimer();
              }}
              className={`p-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1 min-h-[44px] min-w-[44px] cursor-pointer transition-all ${
                isOled
                  ? 'bg-white/10 hover:bg-white/20 text-white'
                  : 'btn-secondary-tactile text-coffee'
              }`}
              title="Reiniciar timer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            {/* Pular */}
            <button
              onClick={() => {
                onSkip();
                resetInactivityTimer();
              }}
              className={`p-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1 min-h-[44px] min-w-[44px] cursor-pointer transition-all ${
                isOled
                  ? 'bg-white/10 hover:bg-white/20 text-white'
                  : 'btn-secondary-tactile text-coffee'
              }`}
              title="Pular para próximo modo"
            >
              <FastForward className="w-4 h-4" />
            </button>

            {/* Concluir (se foco) */}
            {mode === 'focus' && (
              <button
                onClick={() => {
                  onFinishFocus();
                  resetInactivityTimer();
                }}
                className="p-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1 min-h-[44px] min-w-[44px] bg-emerald-600 hover:bg-emerald-700 text-white active:scale-98 cursor-pointer shadow-xs"
                title="Concluir bloco agora e registrar"
              >
                <CheckCircle2 className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Ciclos e Frase Motivacional no Rodapé dos Controles */}
          <div className="flex items-center justify-between w-full px-2 text-[11px] font-bold">
            <span className={isOled ? 'text-white/70' : 'text-coffee-muted'}>
              Ciclos: {cyclesCompleted} 🍅
            </span>
            {prefs.motivationalQuote && (
              <span
                className={`truncate max-w-[200px] sm:max-w-xs font-medium italic ${
                  isOled ? 'text-white/60' : 'text-coffee-muted'
                }`}
                title={prefs.motivationalQuote}
              >
                “{prefs.motivationalQuote}”
              </span>
            )}
            <span className="font-mono text-terracotta">
              {((cyclesCompleted * focusMin) / 60).toFixed(1)}h estudadas
            </span>
          </div>
        </div>
      </footer>
    </div>
    </ModoFocoErrorBoundary>,
    document.body
  );
}
