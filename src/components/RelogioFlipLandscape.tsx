'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  FastForward,
  CheckCircle2,
  Volume2,
  VolumeX,
  Palette,
  Minimize2,
} from 'lucide-react';
import { PomodoroPreferences, WALLPAPER_PRESETS } from '@/utils/pomodoroStorage';

interface RelogioFlipLandscapeProps {
  mode: 'focus' | 'shortBreak' | 'longBreak';
  secondsRemaining: number;
  totalSeconds?: number;
  isRunning: boolean;
  isPaused: boolean;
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
  onToggleSound: () => void;
  onToggleTheme: () => void;
  onClose: () => void;
}

interface FlipCardProps {
  value: string;
  label?: string;
  isTriple: boolean;
  theme: 'default' | 'terracotta';
  isWarning: boolean;
  isPaused: boolean;
  isCompleted: boolean;
}

/**
 * Cartão Flip Mecânico Individual (com dobradiça física 3D e animação split-flap)
 */
function FlipCard({
  value,
  label,
  isTriple,
  theme,
  isWarning,
  isPaused,
  isCompleted,
}: FlipCardProps) {
  const [displayVal, setDisplayVal] = useState(value);
  const [prevVal, setPrevVal] = useState(value);
  const [isFlipping, setIsFlipping] = useState(false);

  useEffect(() => {
    if (value !== displayVal) {
      setPrevVal(displayVal);
      setDisplayVal(value);
      if (!isPaused) {
        setIsFlipping(true);
      }
    }
  }, [value, displayVal, isPaused]);

  // Se pausou durante o flip, reseta a animação
  useEffect(() => {
    if (isPaused) {
      setIsFlipping(false);
    }
  }, [isPaused]);

  const isTerracotta = theme === 'terracotta';
  const cardBg = isTerracotta ? '#1A0F0A' : '#0F0F0F';
  const digitColor = isWarning
    ? '#C85A17'
    : isTerracotta
    ? '#C85A17'
    : '#B8B8B8';
  const cardBorder = isTerracotta
    ? 'rgba(200, 90, 23, 0.22)'
    : 'rgba(255, 255, 255, 0.08)';

  const fontFamily = 'var(--font-bebas-neue), "Oswald", "Bebas Neue", "Barlow Condensed", sans-serif';

  return (
    <div
      className={`relative select-none flex flex-col justify-center items-center ${
        isTriple
          ? 'w-[clamp(110px,29vw,380px)] h-[clamp(180px,66vh,520px)]'
          : 'w-[clamp(150px,44vw,560px)] h-[clamp(200px,72vh,560px)]'
      } rounded-[28px] sm:rounded-[36px] md:rounded-[44px] shadow-[0_24px_48px_rgba(0,0,0,0.85),inset_0_1px_1px_rgba(255,255,255,0.12)] transition-colors duration-300 ${
        isCompleted ? 'animate-pulse ring-2 ring-emerald-500/50' : ''
      }`}
      style={{
        backgroundColor: cardBg,
        border: `1.5px solid ${cardBorder}`,
        perspective: '1200px',
      }}
    >
      {/* =====================================================================
          1. METADE ESTÁTICA SUPERIOR (Revela o novo valor)
          ===================================================================== */}
      <div
        className="absolute top-0 left-0 right-0 h-1/2 overflow-hidden rounded-t-[28px] sm:rounded-t-[36px] md:rounded-t-[44px]"
        style={{ backgroundColor: cardBg }}
      >
        <div
          className={`absolute top-0 left-0 right-0 h-[200%] flex items-center justify-center font-bold tracking-tight transition-opacity duration-200 ${
            isPaused ? 'opacity-50' : isWarning ? 'opacity-100 animate-pulse' : 'opacity-100'
          }`}
          style={{
            color: digitColor,
            fontFamily,
            fontSize: 'clamp(5.5rem, 27vmin, 18rem)',
            lineHeight: 1,
            textShadow: isWarning ? '0 0 24px rgba(200, 90, 23, 0.5)' : 'none',
          }}
        >
          {displayVal}
        </div>
        {/* Gradiente sutil de profundidade */}
        <div className="absolute inset-0 bg-gradient-to-b from-white/[0.04] to-black/25 pointer-events-none" />
      </div>

      {/* =====================================================================
          2. METADE ESTÁTICA INFERIOR (Mantém valor anterior até o flap aterrissar)
          ===================================================================== */}
      <div
        className="absolute bottom-0 left-0 right-0 h-1/2 overflow-hidden rounded-b-[28px] sm:rounded-b-[36px] md:rounded-b-[44px]"
        style={{ backgroundColor: cardBg }}
      >
        <div
          className={`absolute top-[-100%] left-0 right-0 h-[200%] flex items-center justify-center font-bold tracking-tight transition-opacity duration-200 ${
            isPaused ? 'opacity-50' : isWarning ? 'opacity-100 animate-pulse' : 'opacity-100'
          }`}
          style={{
            color: digitColor,
            fontFamily,
            fontSize: 'clamp(5.5rem, 27vmin, 18rem)',
            lineHeight: 1,
            textShadow: isWarning ? '0 0 24px rgba(200, 90, 23, 0.5)' : 'none',
          }}
        >
          {isFlipping ? prevVal : displayVal}
        </div>
        {/* Gradiente sutil de profundidade */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent pointer-events-none" />
      </div>

      {/* =====================================================================
          3. FLAP DINÂMICO 3D (Cai girando de 0deg a -180deg)
          ===================================================================== */}
      {isFlipping && !isPaused && (
        <div
          onAnimationEnd={() => setIsFlipping(false)}
          className="absolute top-0 left-0 right-0 h-1/2 z-10 animate-flip-card pointer-events-none"
        >
          {/* FACE FRONTAL: Mostra a metade de cima do valor anterior (cai para a frente) */}
          <div
            className="absolute inset-0 overflow-hidden rounded-t-[28px] sm:rounded-t-[36px] md:rounded-t-[44px]"
            style={{
              backgroundColor: cardBg,
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
            }}
          >
            <div
              className="absolute top-0 left-0 right-0 h-[200%] flex items-center justify-center font-bold tracking-tight"
              style={{
                color: digitColor,
                fontFamily,
                fontSize: 'clamp(5.5rem, 27vmin, 18rem)',
                lineHeight: 1,
              }}
            >
              {prevVal}
            </div>
            <div className="absolute inset-0 bg-gradient-to-b from-transparent to-black/35 pointer-events-none" />
          </div>

          {/* FACE TRASEIRA: Mostra a metade de baixo do novo valor (completa o flip) */}
          <div
            className="absolute inset-0 overflow-hidden rounded-b-[28px] sm:rounded-b-[36px] md:rounded-b-[44px]"
            style={{
              backgroundColor: cardBg,
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
              transform: 'rotateX(180deg)',
            }}
          >
            <div
              className="absolute top-[-100%] left-0 right-0 h-[200%] flex items-center justify-center font-bold tracking-tight"
              style={{
                color: digitColor,
                fontFamily,
                fontSize: 'clamp(5.5rem, 27vmin, 18rem)',
                lineHeight: 1,
              }}
            >
              {displayVal}
            </div>
            <div className="absolute inset-0 bg-gradient-to-t from-transparent to-black/35 pointer-events-none" />
          </div>
        </div>
      )}

      {/* =====================================================================
          4. LINHA CENTRAL DA DOBRADIÇA & PINOS FÍSICOS LATERAIS
          ===================================================================== */}
      {/* Linha horizontal fina de fenda mecânica */}
      <div
        className="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-[2px] z-20 pointer-events-none"
        style={{
          backgroundColor: '#000000',
          boxShadow: isTerracotta
            ? '0 1px 0 rgba(200, 90, 23, 0.15), 0 -1px 0 rgba(0,0,0,0.8)'
            : '0 1px 0 rgba(255, 255, 255, 0.08), 0 -1px 0 rgba(0,0,0,0.8)',
        }}
      />

      {/* Pino de dobradiça esquerdo */}
      <div
        className="absolute -left-1 sm:-left-1.5 top-1/2 -translate-y-1/2 w-2 sm:w-2.5 h-4 sm:h-5 rounded-r-md z-30 pointer-events-none"
        style={{
          backgroundColor: '#050505',
          border: '1px solid rgba(255,255,255,0.1)',
          boxShadow: 'inset 0 1px 2px rgba(255,255,255,0.1)',
        }}
      />

      {/* Pino de dobradiça direito */}
      <div
        className="absolute -right-1 sm:-right-1.5 top-1/2 -translate-y-1/2 w-2 sm:w-2.5 h-4 sm:h-5 rounded-l-md z-30 pointer-events-none"
        style={{
          backgroundColor: '#050505',
          border: '1px solid rgba(255,255,255,0.1)',
          boxShadow: 'inset 0 1px 2px rgba(255,255,255,0.1)',
        }}
      />

      {/* =====================================================================
          5. RÓTULO RETRO NO CANTO INFERIOR ESQUERDO (Ex: FOCO / DESCANSO / PAUSADO)
          ===================================================================== */}
      {label && (
        <div className="absolute left-4 sm:left-6 md:left-8 bottom-3 sm:bottom-4 md:bottom-5 z-20 pointer-events-none flex items-center gap-1.5">
          <span
            className={`font-mono font-bold tracking-widest text-[10px] sm:text-xs md:text-sm uppercase flex items-center gap-1.5 transition-colors ${
              isPaused
                ? 'text-amber-400'
                : isWarning
                ? 'text-[#C85A17]'
                : isTerracotta
                ? 'text-[#C85A17]/85'
                : 'text-[#B8B8B8]/75'
            }`}
          >
            <span
              className={`w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full inline-block ${
                isPaused
                  ? 'bg-amber-400'
                  : isWarning
                  ? 'bg-[#C85A17] animate-pulse'
                  : 'bg-emerald-500 animate-pulse'
              }`}
            />
            <span>{label}</span>
          </span>
        </div>
      )}
    </div>
  );
}

/**
 * Componente Principal: Relógio Flip em Paisagem Fullscreen
 */
export function RelogioFlipLandscape({
  mode,
  secondsRemaining,
  isRunning,
  isPaused,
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
  onToggleSound,
  onToggleTheme,
  onClose,
}: RelogioFlipLandscapeProps) {
  const [controlsVisible, setControlsVisible] = useState(true);
  const [tapFeedback, setTapFeedback] = useState<'play' | 'pause' | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const inactivityTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Inatividade de 5 segundos esmaece controles
  const resetInactivity = useCallback(() => {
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
    resetInactivity();
    return () => {
      if (inactivityTimerRef.current) clearTimeout(inactivityTimerRef.current);
    };
  }, [isRunning, isPaused, resetInactivity]);

  // Teclado (Espaço = play/pause, Esc = fechar)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      if (e.key === ' ' || e.code === 'Space') {
        e.preventDefault();
        handleCenterToggle();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isRunning, onStart, onPause]);

  // Toque no centro da tela alterna Play / Pause com feedback visual imediato
  const handleCenterToggle = () => {
    resetInactivity();
    if (isRunning) {
      setTapFeedback('pause');
      onPause();
    } else {
      setTapFeedback('play');
      onStart();
    }
    setTimeout(() => {
      setTapFeedback(null);
    }, 450);
  };

  // Decomposição dos tempos
  const totalMin = Math.floor(secondsRemaining / 60);
  const sec = secondsRemaining % 60;
  const hasHours = totalMin > 99;
  const hours = Math.floor(totalMin / 60);
  const displayMin = hasHours ? totalMin % 60 : totalMin;

  const hoursStr = String(hours).padStart(2, '0');
  const minutesStr = String(displayMin).padStart(2, '0');
  const secondsStr = String(sec).padStart(2, '0');

  const isWarning = secondsRemaining <= 10 && secondsRemaining > 0 && mode === 'focus';
  const isCompleted = secondsRemaining === 0;
  const theme = prefs.flipTheme || 'default';

  // Rótulo do canto inferior esquerdo
  const modeLabel = isPaused
    ? 'PAUSADO'
    : mode === 'focus'
    ? 'FOCO'
    : 'DESCANSO';

  // Wallpaper com transparência preservando fundo preto puro (#000)
  const activePreset = WALLPAPER_PRESETS.find((p) => p.id === prefs.wallpaperId);
  const isCustom = prefs.wallpaperId === 'custom' && !!customWallpaperUrl;
  let bgStyle: React.CSSProperties = {};
  if (isCustom) {
    bgStyle = {
      backgroundImage: `url(${customWallpaperUrl})`,
      backgroundSize: 'cover',
      backgroundPosition: 'center',
    };
  } else if (activePreset && prefs.wallpaperId !== 'none') {
    bgStyle = { background: activePreset.cssBackground };
  }

  return (
    <div
      ref={containerRef}
      data-modo-foco-root="true"
      onMouseMove={resetInactivity}
      onTouchStart={resetInactivity}
      className="fixed inset-0 top-0 left-0 right-0 bottom-0 z-[999999] h-[100dvh] w-[100dvw] min-h-[100dvh] bg-[#000000] text-white flex flex-col justify-between overflow-hidden select-none pl-[env(safe-area-inset-left,12px)] pr-[env(safe-area-inset-right,12px)] pt-[env(safe-area-inset-top,8px)] pb-[env(safe-area-inset-bottom,10px)]"
    >
      {/* Imagem de Fundo Motivacional com Transparência Suave (se ativada) */}
      {(isCustom || (activePreset && prefs.wallpaperId !== 'none')) && (
        <div
          className="absolute inset-0 pointer-events-none transition-opacity duration-500"
          style={{
            ...bgStyle,
            opacity: Math.max(0.08, Math.min(0.28, prefs.wallpaperOpacity / 100)),
            filter: prefs.wallpaperBlur > 0 ? `blur(${prefs.wallpaperBlur}px)` : 'none',
          }}
        />
      )}

      {/* =======================================================================
          ÁREA CENTRAL: OS CARTÕES FLIP (DOIS LADO A LADO ~45% DA LARGURA)
          Toque no centro da tela alterna Play / Pause
          ======================================================================= */}
      <main
        onClick={handleCenterToggle}
        className="relative z-10 flex-1 flex items-center justify-center gap-4 sm:gap-6 md:gap-8 px-2 sm:px-4 cursor-pointer"
        title={isRunning ? 'Clique no centro para pausar' : 'Clique no centro para iniciar'}
      >
        {hasHours && (
          <FlipCard
            value={hoursStr}
            isTriple={true}
            theme={theme}
            isWarning={isWarning}
            isPaused={isPaused}
            isCompleted={isCompleted}
          />
        )}

        {/* Cartão de Minutos com o rótulo retro FOCO/DESCANSO/PAUSADO */}
        <FlipCard
          value={minutesStr}
          label={modeLabel}
          isTriple={hasHours}
          theme={theme}
          isWarning={isWarning}
          isPaused={isPaused}
          isCompleted={isCompleted}
        />

        {/* Cartão de Segundos */}
        <FlipCard
          value={secondsStr}
          isTriple={hasHours}
          theme={theme}
          isWarning={isWarning}
          isPaused={isPaused}
          isCompleted={isCompleted}
        />

        {/* Feedback Visual ao Tocar no Centro */}
        {tapFeedback && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none animate-in fade-in zoom-in-75 duration-200">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-black/75 border border-white/20 backdrop-blur-md flex items-center justify-center shadow-2xl">
              {tapFeedback === 'play' ? (
                <Play className="w-8 h-8 sm:w-10 sm:h-10 text-emerald-400 fill-current translate-x-0.5" />
              ) : (
                <Pause className="w-8 h-8 sm:w-10 sm:h-10 text-amber-400 fill-current" />
              )}
            </div>
          </div>
        )}
      </main>

      {/* =======================================================================
          RODAPÉ DISCRETO: CONTROLES MÍNIMOS & METADADOS (AUTO-ESMAECE APÓS 5S)
          ======================================================================= */}
      <footer
        onClick={(e) => e.stopPropagation()}
        className={`relative z-20 w-full max-w-2xl mx-auto flex flex-col items-center gap-1.5 transition-all duration-500 pb-1 ${
          controlsVisible
            ? 'opacity-100 translate-y-0'
            : 'opacity-0 translate-y-3 pointer-events-none'
        }`}
      >
        {/* Barra Mínima de Ícones (opacidade suave ~40% em repouso) */}
        <div className="flex items-center justify-center gap-1.5 sm:gap-2.5 px-3 py-1 rounded-2xl bg-black/60 border border-white/10 backdrop-blur-md">
          {/* Iniciar / Pausar */}
          <button
            onClick={handleCenterToggle}
            className="p-2 sm:p-2.5 rounded-xl text-white opacity-40 hover:opacity-100 active:scale-95 transition-all min-h-[44px] min-w-[44px] flex items-center justify-center cursor-pointer"
            title={isRunning ? 'Pausar (Espaço)' : 'Iniciar (Espaço)'}
            aria-label={isRunning ? 'Pausar foco' : 'Iniciar foco'}
          >
            {isRunning ? (
              <Pause className="w-4 h-4 sm:w-4.5 sm:h-4.5 fill-current" />
            ) : (
              <Play className="w-4 h-4 sm:w-4.5 sm:h-4.5 fill-current" />
            )}
          </button>

          {/* Reiniciar */}
          <button
            onClick={onReset}
            className="p-2 sm:p-2.5 rounded-xl text-white opacity-40 hover:opacity-100 active:scale-95 transition-all min-h-[44px] min-w-[44px] flex items-center justify-center cursor-pointer"
            title="Reiniciar bloco"
            aria-label="Reiniciar timer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          {/* Pular */}
          <button
            onClick={onSkip}
            className="p-2 sm:p-2.5 rounded-xl text-white opacity-40 hover:opacity-100 active:scale-95 transition-all min-h-[44px] min-w-[44px] flex items-center justify-center cursor-pointer"
            title="Pular modo"
            aria-label="Pular para próximo modo"
          >
            <FastForward className="w-4 h-4" />
          </button>

          {/* Concluir Bloco (só em foco) */}
          {mode === 'focus' && (
            <button
              onClick={onFinishFocus}
              className="p-2 sm:p-2.5 rounded-xl text-emerald-400 opacity-60 hover:opacity-100 active:scale-95 transition-all min-h-[44px] min-w-[44px] flex items-center justify-center cursor-pointer"
              title="Concluir bloco e salvar no histórico"
              aria-label="Concluir foco agora"
            >
              <CheckCircle2 className="w-4 h-4" />
            </button>
          )}

          {/* Som Ativo/Mudo */}
          <button
            onClick={onToggleSound}
            className="p-2 sm:p-2.5 rounded-xl text-white opacity-40 hover:opacity-100 active:scale-95 transition-all min-h-[44px] min-w-[44px] flex items-center justify-center cursor-pointer"
            title={prefs.soundEnabled ? 'Silenciar som' : 'Ativar som'}
            aria-label="Alternar som do timer"
          >
            {prefs.soundEnabled && prefs.soundType !== 'silence' ? (
              <Volume2 className="w-4 h-4" />
            ) : (
              <VolumeX className="w-4 h-4" />
            )}
          </button>

          {/* Alternar Tema Padrão vs Terracota */}
          <button
            onClick={onToggleTheme}
            className={`p-2 sm:p-2.5 rounded-xl transition-all min-h-[44px] min-w-[44px] flex items-center justify-center cursor-pointer ${
              theme === 'terracotta'
                ? 'text-[#C85A17] opacity-90'
                : 'text-white opacity-40 hover:opacity-100'
            }`}
            title={theme === 'terracotta' ? 'Tema: Terracota (Clique para Padrão)' : 'Tema: Preto Padrão (Clique para Terracota)'}
            aria-label="Alternar tema dos cartões flip"
          >
            <Palette className="w-4 h-4" />
          </button>

          {/* Sair do Modo Foco */}
          <button
            onClick={onClose}
            className="p-2 sm:p-2.5 rounded-xl text-white opacity-40 hover:opacity-100 active:scale-95 transition-all min-h-[44px] min-w-[44px] flex items-center justify-center cursor-pointer"
            title="Sair do Modo Foco (Esc)"
            aria-label="Sair da tela cheia"
          >
            <Minimize2 className="w-4 h-4" />
          </button>
        </div>

        {/* Linha discreta com Ciclos, Nome da Aula e Frase Motivacional */}
        <div className="flex items-center justify-between w-full px-4 text-[10px] sm:text-[11px] font-medium text-white/40 tracking-wider">
          <div className="flex items-center gap-2 truncate">
            <span>Ciclos: {cyclesCompleted} 🍅</span>
            {selectedTaskTitle && (
              <span className="truncate max-w-[160px] sm:max-w-xs text-white/55">
                • {selectedTaskTitle}
              </span>
            )}
          </div>

          {prefs.motivationalQuote && (
            <span className="hidden md:inline italic truncate max-w-sm text-white/35">
              “{prefs.motivationalQuote}”
            </span>
          )}

          <span className="font-mono text-[#C85A17]/80 shrink-0 font-bold">
            {((cyclesCompleted * focusMin) / 60).toFixed(1)}h
          </span>
        </div>
      </footer>
    </div>
  );
}

