'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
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

export type PomodoroMode = 'focus' | 'shortBreak' | 'longBreak';

interface ModoFocoFullscreenProps {
  isOpen: boolean;
  onClose: () => void;
  mode: PomodoroMode;
  timeFormatted: string;
  progressPercent: number;
  isRunning: boolean;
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
}

export function ModoFocoFullscreen({
  isOpen,
  onClose,
  mode,
  timeFormatted,
  progressPercent,
  isRunning,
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
}: ModoFocoFullscreenProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [wakeLockSupported, setWakeLockSupported] = useState(true);
  const [isLandscape, setIsLandscape] = useState(false);
  const wakeLockRef = useRef<any>(null);
  const inactivityTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Monitora orientação em tempo real via matchMedia sem afetar o timer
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

  // Bloqueio de rolagem da página quando em tela cheia
  useEffect(() => {
    if (isOpen) {
      const origOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = origOverflow;
      };
    }
  }, [isOpen]);

  // Fullscreen API nativo com fallback suave para overlay (sem travar orientação)
  useEffect(() => {
    if (isOpen) {
      try {
        if (containerRef.current && !document.fullscreenElement) {
          const req =
            containerRef.current.requestFullscreen ||
            (containerRef.current as any).webkitRequestFullscreen;
          if (req) {
            req.call(containerRef.current).catch(() => {
              // Fallback para overlay fixed normal no iOS
            });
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
      // Libera orientação da tela ao sair do modo foco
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

  // Timer de inatividade de 5s para esmaecer controles
  const resetInactivityTimer = useCallback(() => {
    setControlsVisible(true);
    if (inactivityTimerRef.current) {
      clearTimeout(inactivityTimerRef.current);
    }

    if (isRunning) {
      inactivityTimerRef.current = setTimeout(() => {
        setControlsVisible(false);
      }, 5000);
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
        onClose();
      } else if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        onClose();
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

  if (!isOpen) return null;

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

  // Raio do anel circular de progresso
  const circleRadius = 140;
  const strokeWidth = 8;
  const circumference = 2 * Math.PI * circleRadius;
  const strokeDashoffset = circumference - (progressPercent / 100) * circumference;

  return (
    <div
      ref={containerRef}
      onMouseMove={resetInactivityTimer}
      onTouchStart={resetInactivityTimer}
      onClick={() => {
        if (!controlsVisible) setControlsVisible(true);
      }}
      data-orientation={isLandscape ? 'landscape' : 'portrait'}
      className={`fixed inset-0 z-[100] min-h-[100dvh] h-[100dvh] select-none flex flex-col justify-between motion-reduce:transition-none transition-colors duration-500 overflow-hidden pl-[env(safe-area-inset-left,0px)] pr-[env(safe-area-inset-right,0px)] ${
        isOled ? 'bg-[#050403] text-white' : 'bg-[#F6F4F0] text-coffee'
      }`}
      style={bgInlineStyle}
    >
      {/* Camada de Overlay com Desfoque e Contraste Mínimo de 4.5:1 */}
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
          1. CABEÇALHO (MODO RETRATO)
          ===================================================================== */}
      <header
        className={`landscape:hidden relative z-10 w-full px-4 sm:px-8 pt-4 sm:pt-6 transition-opacity duration-300 ${
          controlsVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-3">
          {/* Badge de Modo */}
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs sm:text-sm font-extrabold shadow-xs ${
                mode === 'focus'
                  ? 'bg-terracotta text-white'
                  : mode === 'shortBreak'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-[#8E3608] text-white'
              }`}
            >
              {mode === 'focus' ? (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Foco ({focusMin}m)</span>
                </>
              ) : (
                <>
                  <Coffee className="w-4 h-4" />
                  <span>Descanso</span>
                </>
              )}
            </span>

            {/* Nome da aula em foco */}
            {mode === 'focus' && selectedTaskTitle && (
              <span
                className={`text-xs sm:text-sm font-semibold truncate max-w-[180px] sm:max-w-xs md:max-w-md ${
                  isOled ? 'text-white/80' : 'text-coffee-muted'
                }`}
                title={selectedTaskTitle}
              >
                • {selectedTaskTitle}
              </span>
            )}
          </div>

          {/* Controles do Topo (Som, OLED, Fechar/Sair) */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Toggle Som */}
            <button
              onClick={onToggleSound}
              className={`p-2 sm:px-3 sm:py-2 rounded-xl text-xs font-bold transition-all min-h-[44px] min-w-[44px] flex items-center justify-center cursor-pointer ${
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

            {/* Toggle Modo OLED / Noturno */}
            <button
              onClick={onToggleOled}
              className={`p-2 sm:px-3 sm:py-2 rounded-xl text-xs font-bold transition-all min-h-[44px] min-w-[44px] flex items-center justify-center cursor-pointer ${
                isOled
                  ? 'bg-white/10 hover:bg-white/20 text-amber-300'
                  : 'btn-secondary-tactile text-coffee'
              }`}
              title={isOled ? 'Desativar modo OLED' : 'Ativar modo OLED (economiza bateria)'}
              aria-label="Alternar Modo OLED"
            >
              {isOled ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {/* Botão Sair / Minimizar Tela Cheia */}
            <button
              onClick={onClose}
              className={`p-2 sm:px-3 sm:py-2 rounded-xl text-xs font-bold transition-all min-h-[44px] min-w-[44px] flex items-center justify-center cursor-pointer ${
                isOled
                  ? 'bg-terracotta text-white hover:bg-terracotta/90'
                  : 'btn-secondary-tactile text-coffee'
              }`}
              title="Sair do Modo Foco (Esc ou F)"
              aria-label="Sair da tela cheia"
            >
              <Minimize2 className="w-4 h-4" />
              <span className="hidden sm:inline ml-1.5 text-xs">Sair (Esc)</span>
            </button>
          </div>
        </div>
      </header>

      {/* =====================================================================
          2. CORPO PRINCIPAL
          - Em Retrato: Timer centralizado verticalmente
          - Em Paisagem: 2 Colunas (Timer à esquerda, Controles à direita)
          ===================================================================== */}
      <main className="relative z-10 flex-1 flex flex-col landscape:flex-row items-center justify-center landscape:justify-around px-4 sm:px-8 py-2 sm:py-6 overflow-hidden">
        {/* COLUNA ESQUERDA (TIMER + ANEL DE PROGRESSO + FRASE) */}
        <div className="relative flex flex-col items-center justify-center max-w-full">
          {/* Anel SVG de Progresso */}
          <div className="relative flex items-center justify-center">
            <svg
              className="w-[260px] h-[260px] sm:w-[340px] sm:h-[340px] md:w-[420px] md:h-[420px] landscape:w-[220px] landscape:h-[220px] sm:landscape:w-[260px] sm:landscape:h-[260px] transform -rotate-90 pointer-events-none"
              viewBox="0 0 320 320"
            >
              {/* Trilha de fundo */}
              <circle
                cx="160"
                cy="160"
                r={circleRadius}
                fill="none"
                stroke={isOled ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)'}
                strokeWidth={strokeWidth}
              />
              {/* Trilha preenchida com gradiente tátil */}
              <circle
                cx="160"
                cy="160"
                r={circleRadius}
                fill="none"
                stroke={
                  mode === 'focus'
                    ? isOled
                      ? '#E66E28'
                      : '#C85A17'
                    : mode === 'shortBreak'
                    ? '#059669'
                    : '#8E3608'
                }
                strokeWidth={strokeWidth}
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                className="transition-all duration-500 ease-out"
              />
            </svg>

            {/* Display de Tempo Central Gigante */}
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-3">
              <div
                className={`font-black font-mono tabular-nums tracking-tighter leading-none ${
                  isOled
                    ? mode === 'focus'
                      ? 'text-white'
                      : 'text-emerald-400'
                    : mode === 'focus'
                    ? 'text-[#1F140E]'
                    : mode === 'shortBreak'
                    ? 'text-emerald-800'
                    : 'text-[#8E3608]'
                }`}
                style={{
                  fontSize: 'clamp(3.4rem, 13vw, 7.5rem)',
                }}
              >
                {timeFormatted}
              </div>

              {/* Rótulo do Progresso */}
              <span
                className={`mt-1.5 sm:mt-2 font-mono text-[11px] sm:text-xs font-bold tracking-wider ${
                  isOled ? 'text-white/60' : 'text-coffee-muted'
                }`}
              >
                {progressPercent}% CONCLUÍDO
              </span>
            </div>
          </div>

          {/* Frase Motivacional Segura (Texto Puro) */}
          {prefs.motivationalQuote && (
            <p
              className={`mt-3 sm:mt-5 text-xs sm:text-sm font-medium tracking-wide text-center max-w-sm px-4 transition-opacity duration-300 ${
                isOled ? 'text-white/70' : 'text-coffee-muted'
              } ${controlsVisible ? 'opacity-100' : 'opacity-40'}`}
            >
              “{prefs.motivationalQuote}”
            </p>
          )}

          {/* Alerta de Wake Lock não suportado (se aplicável) */}
          {!wakeLockSupported && controlsVisible && (
            <div className="mt-2 flex items-center gap-1.5 text-[11px] text-amber-500 font-semibold">
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>Dica: mantenha a tela ligada para não perder o ritmo.</span>
            </div>
          )}
        </div>

        {/* =====================================================================
            COLUNA DIREITA EM PAISAGEM (CONTROLES + STATUS + AÇÕES)
            Aparece apenas quando a orientação for paisagem (landscape)
            ===================================================================== */}
        <div
          className={`hidden landscape:flex flex-col justify-between w-full max-w-sm pl-6 py-2 transition-opacity duration-300 ${
            controlsVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
        >
          {/* Topo da coluna direita */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-extrabold shadow-xs ${
                  mode === 'focus'
                    ? 'bg-terracotta text-white'
                    : mode === 'shortBreak'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-[#8E3608] text-white'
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

              <div className="flex items-center gap-1.5">
                <button
                  onClick={onToggleSound}
                  className={`p-2 rounded-xl text-xs font-bold transition-all min-h-[44px] min-w-[44px] flex items-center justify-center cursor-pointer ${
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

                <button
                  onClick={onToggleOled}
                  className={`p-2 rounded-xl text-xs font-bold transition-all min-h-[44px] min-w-[44px] flex items-center justify-center cursor-pointer ${
                    isOled
                      ? 'bg-white/10 hover:bg-white/20 text-amber-300'
                      : 'btn-secondary-tactile text-coffee'
                  }`}
                  title={isOled ? 'Desativar modo OLED' : 'Ativar modo OLED'}
                  aria-label="Alternar Modo OLED"
                >
                  {isOled ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                </button>

                <button
                  onClick={onClose}
                  className={`p-2 rounded-xl text-xs font-bold transition-all min-h-[44px] min-w-[44px] flex items-center justify-center cursor-pointer ${
                    isOled
                      ? 'bg-terracotta text-white hover:bg-terracotta/90'
                      : 'btn-secondary-tactile text-coffee'
                  }`}
                  title="Sair do Modo Foco (Esc)"
                  aria-label="Sair da tela cheia"
                >
                  <Minimize2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            {mode === 'focus' && selectedTaskTitle && (
              <p
                className={`text-xs font-semibold truncate ${
                  isOled ? 'text-white/80' : 'text-coffee-muted'
                }`}
              >
                Aula: {selectedTaskTitle}
              </p>
            )}
          </div>

          {/* Botões de Ação na Coluna Direita Paisagem */}
          <div className="space-y-2 py-3">
            {!isRunning ? (
              <button
                onClick={onStart}
                className={`w-full py-3.5 px-4 rounded-2xl text-sm font-extrabold flex items-center justify-center gap-2 min-h-[48px] shadow-tactile active:scale-98 transition-all cursor-pointer ${
                  mode === 'focus'
                    ? 'btn-tactile text-white'
                    : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                }`}
              >
                <Play className="w-4 h-4 fill-current" />
                <span>{mode === 'focus' ? 'Iniciar Foco' : 'Iniciar Descanso'}</span>
              </button>
            ) : (
              <button
                onClick={onPause}
                className="w-full py-3.5 px-4 rounded-2xl text-sm font-extrabold flex items-center justify-center gap-2 min-h-[48px] bg-[#8E3608] text-white shadow-tactile active:scale-98 transition-all cursor-pointer"
              >
                <Pause className="w-4 h-4 fill-current" />
                <span>Pausar (Espaço)</span>
              </button>
            )}

            <div className="grid grid-cols-3 gap-1.5">
              <button
                onClick={onReset}
                className={`p-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1 min-h-[44px] cursor-pointer transition-all ${
                  isOled
                    ? 'bg-white/10 hover:bg-white/20 text-white'
                    : 'btn-secondary-tactile text-coffee'
                }`}
                title="Reiniciar"
              >
                <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                <span>Reset</span>
              </button>

              <button
                onClick={onSkip}
                className={`p-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1 min-h-[44px] cursor-pointer transition-all ${
                  isOled
                    ? 'bg-white/10 hover:bg-white/20 text-white'
                    : 'btn-secondary-tactile text-coffee'
                }`}
                title="Pular"
              >
                <FastForward className="w-3.5 h-3.5 shrink-0" />
                <span>Pular</span>
              </button>

              {mode === 'focus' ? (
                <button
                  onClick={onFinishFocus}
                  className="p-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1 min-h-[44px] bg-emerald-600 hover:bg-emerald-700 text-white active:scale-98 cursor-pointer shadow-xs"
                  title="Concluir"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>Concluir</span>
                </button>
              ) : (
                <div />
              )}
            </div>
          </div>

          {/* Ciclos na Coluna Direita Paisagem */}
          <div className="flex items-center justify-between text-xs pt-2 border-t border-white/10">
            <span className={`font-bold ${isOled ? 'text-white/80' : 'text-coffee'}`}>
              Ciclos: {cyclesCompleted} 🍅
            </span>
            <span className="font-mono font-bold text-terracotta">
              {((cyclesCompleted * focusMin) / 60).toFixed(1)}h estudadas
            </span>
          </div>
        </div>
      </main>

      {/* =====================================================================
          3. RODAPÉ (MODO RETRATO)
          Esmaece após 5s de inatividade enquanto o timer roda
          ===================================================================== */}
      <footer
        className={`landscape:hidden relative z-10 w-full px-4 sm:px-8 pb-6 sm:pb-8 pt-2 transition-opacity duration-300 ${
          controlsVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        <div className="max-w-xl mx-auto space-y-4">
          {/* Botões de Ação Táteis */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 w-full">
            {/* Iniciar / Pausar Principal */}
            {!isRunning ? (
              <button
                onClick={onStart}
                className={`w-full sm:flex-1 py-4 px-6 rounded-2xl text-base font-extrabold flex items-center justify-center gap-2 min-h-[52px] shadow-tactile active:scale-98 transition-all cursor-pointer ${
                  mode === 'focus'
                    ? 'btn-tactile text-white'
                    : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                }`}
              >
                <Play className="w-5 h-5 fill-current" />
                <span>{mode === 'focus' ? 'Iniciar Foco' : 'Iniciar Descanso'}</span>
              </button>
            ) : (
              <button
                onClick={onPause}
                className="w-full sm:flex-1 py-4 px-6 rounded-2xl text-base font-extrabold flex items-center justify-center gap-2 min-h-[52px] bg-[#8E3608] text-white shadow-tactile active:scale-98 transition-all cursor-pointer"
              >
                <Pause className="w-5 h-5 fill-current" />
                <span>Pausar (Espaço)</span>
              </button>
            )}

            {/* Ações Secundárias */}
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <button
                onClick={onReset}
                className={`flex-1 sm:flex-none px-4 py-3.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 min-h-[48px] min-w-[48px] cursor-pointer transition-all ${
                  isOled
                    ? 'bg-white/10 hover:bg-white/20 text-white'
                    : 'btn-secondary-tactile text-coffee'
                }`}
                title="Reiniciar timer"
              >
                <RotateCcw className="w-4 h-4 shrink-0" />
                <span className="sm:hidden">Reiniciar</span>
              </button>

              <button
                onClick={onSkip}
                className={`flex-1 sm:flex-none px-4 py-3.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 min-h-[48px] min-w-[48px] cursor-pointer transition-all ${
                  isOled
                    ? 'bg-white/10 hover:bg-white/20 text-white'
                    : 'btn-secondary-tactile text-coffee'
                }`}
                title="Pular para próximo modo"
              >
                <FastForward className="w-4 h-4 shrink-0" />
                <span className="sm:hidden">Pular</span>
              </button>

              {mode === 'focus' && (
                <button
                  onClick={onFinishFocus}
                  className="flex-1 sm:flex-none px-4 py-3.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 min-h-[48px] bg-emerald-600 hover:bg-emerald-700 text-white active:scale-98 cursor-pointer shadow-xs"
                  title="Concluir bloco agora e registrar"
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Concluir</span>
                </button>
              )}
            </div>
          </div>

          {/* Ciclos de Hoje (🍅) */}
          <div className="flex items-center justify-between text-xs pt-2 border-t border-white/10 sm:border-coffee/10">
            <div className="flex items-center gap-2">
              <span className={`font-bold ${isOled ? 'text-white/80' : 'text-coffee'}`}>
                Ciclos Hoje:
              </span>
              <div className="flex items-center gap-1">
                {Array.from({ length: Math.min(8, Math.max(4, cyclesCompleted + 1)) }).map((_, i) => (
                  <span
                    key={i}
                    className={`text-sm ${
                      i < cyclesCompleted ? 'opacity-100 scale-110' : 'opacity-25 grayscale'
                    }`}
                  >
                    🍅
                  </span>
                ))}
              </div>
            </div>

            <span className={`font-mono font-bold ${isOled ? 'text-terracotta' : 'text-terracotta'}`}>
              {cyclesCompleted} ciclos ({((cyclesCompleted * focusMin) / 60).toFixed(1)}h)
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
