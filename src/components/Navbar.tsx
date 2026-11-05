'use client';

import React from 'react';
import {
  LayoutDashboard,
  MapPin,
  Timer,
  BarChart3,
  BookOpen,
  Settings,
  PlusCircle,
  Flame,
  Calendar,
} from 'lucide-react';

export type TabType = 'dashboard' | 'trilha' | 'timer' | 'metricas' | 'historico' | 'config';

interface NavbarProps {
  currentTab: TabType;
  onSelectTab: (tab: TabType) => void;
  onOpenRegisterModal: () => void;
  totalDays: number;
  completedDays: number;
  todayHours: number;
}

export function Navbar({
  currentTab,
  onSelectTab,
  onOpenRegisterModal,
  totalDays,
  completedDays,
  todayHours,
}: NavbarProps) {
  const percent = ((completedDays / totalDays) * 100).toFixed(0);

  return (
    <>
      {/* =========================================================================
          TOP NAVBAR - DESKTOP & MOBILE HEADER
          ========================================================================= */}
      <header className="sticky top-0 z-40 bg-card/95 backdrop-blur-md border-b border-surface-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          
          {/* ZONA 1: Logo + Título + Selo 180D */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-[#C85A17] to-[#A25265] flex items-center justify-center text-white shadow-xs flex-shrink-0">
              <Flame className="w-5 h-5 text-[#FAF6F0]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-[#1F140E] text-base sm:text-lg tracking-tight">
                  Organize<span className="text-terracotta">Estudo</span>
                </span>
                <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold bg-terracotta/10 text-terracotta border border-terracotta/20">
                  180 Dias
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-coffee-muted font-medium hidden sm:block">
                Jornada Fullstack & SaaS Pro • Clovin DEV
              </p>
            </div>
          </div>

          {/* ZONA 2: Abas de Navegação (Desktop) */}
          <nav className="hidden lg:flex items-center bg-[#F7F3EE] p-1.5 rounded-2xl border border-coffee/10">
            <button
              onClick={() => onSelectTab('dashboard')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap flex items-center gap-1.5 ${
                currentTab === 'dashboard' ? 'btn-tactile' : 'btn-secondary-tactile'
              }`}
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              Início
            </button>

            <button
              onClick={() => onSelectTab('trilha')}
              className={`ml-1 px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap flex items-center gap-1.5 ${
                currentTab === 'trilha' ? 'btn-tactile' : 'btn-secondary-tactile'
              }`}
            >
              <MapPin className="w-3.5 h-3.5" />
              Cronograma
            </button>

            <button
              onClick={() => onSelectTab('timer')}
              className={`ml-1 px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap flex items-center gap-1.5 ${
                currentTab === 'timer' ? 'btn-tactile' : 'btn-secondary-tactile'
              }`}
            >
              <Timer className="w-3.5 h-3.5" />
              Pomodoro
            </button>

            <button
              onClick={() => onSelectTab('metricas')}
              className={`ml-1 px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap flex items-center gap-1.5 ${
                currentTab === 'metricas' ? 'btn-tactile' : 'btn-secondary-tactile'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              Gráficos & Ranking
            </button>

            <button
              onClick={() => onSelectTab('historico')}
              className={`ml-1 px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap flex items-center gap-1.5 ${
                currentTab === 'historico' ? 'btn-tactile' : 'btn-secondary-tactile'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              Diário
            </button>

            <button
              onClick={() => onSelectTab('config')}
              className={`ml-1 px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap flex items-center ${
                currentTab === 'config' ? 'btn-tactile' : 'btn-secondary-tactile'
              }`}
              title="Ajustes & Backup"
            >
              <Settings className="w-3.5 h-3.5" />
            </button>
          </nav>

          {/* ZONA 3: Status & Ação */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Pill de Dias */}
            <div className="flex items-center gap-1.5 bg-canvas px-2.5 py-1.5 rounded-xl border border-surface-border text-xs">
              <Calendar className="w-3.5 h-3.5 text-terracotta" />
              <span className="font-mono font-bold text-coffee tabular-nums">
                {completedDays}/{totalDays}d
              </span>
              <span className="hidden sm:inline text-coffee-faint">({percent}%)</span>
              <span className="hidden md:inline-block w-1 h-3 bg-surface-border mx-1" />
              <span className="hidden md:inline font-mono font-semibold text-terracotta">
                {todayHours.toFixed(1)}h hoje
              </span>
            </div>

            {/* Botão Registrar Estudo Hoje */}
            <button
              onClick={onOpenRegisterModal}
              className="btn-tactile px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Registrar</span>
            </button>

            {/* Botão Config no Mobile */}
            <button
              onClick={() => onSelectTab('config')}
              className="lg:hidden p-2 rounded-xl border border-surface-border text-coffee-muted bg-canvas"
              title="Configurações"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* =========================================================================
          BOTTOM NAVBAR - MOBILE FIRST FIXED BAR (5 ABAS PRINCIPAIS)
          ========================================================================= */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-card/95 backdrop-blur-lg border-t border-surface-border px-2 py-1 pb-safe shadow-lg">
        <div className="flex items-center justify-around max-w-md mx-auto">
          <button
            onClick={() => onSelectTab('dashboard')}
            className={`flex flex-col items-center py-1.5 px-2 rounded-xl transition-all ${
              currentTab === 'dashboard'
                ? 'text-terracotta font-bold scale-105'
                : 'text-coffee-muted font-medium'
            }`}
          >
            <LayoutDashboard className="w-5 h-5 mb-0.5" />
            <span className="text-[10px]">Início</span>
          </button>

          <button
            onClick={() => onSelectTab('trilha')}
            className={`flex flex-col items-center py-1.5 px-2 rounded-xl transition-all ${
              currentTab === 'trilha'
                ? 'text-terracotta font-bold scale-105'
                : 'text-coffee-muted font-medium'
            }`}
          >
            <MapPin className="w-5 h-5 mb-0.5" />
            <span className="text-[10px]">Trilha</span>
          </button>

          <button
            onClick={() => onSelectTab('timer')}
            className={`flex flex-col items-center py-1.5 px-2 rounded-xl transition-all ${
              currentTab === 'timer'
                ? 'text-terracotta font-bold scale-105'
                : 'text-coffee-muted font-medium'
            }`}
          >
            <Timer className="w-5 h-5 mb-0.5" />
            <span className="text-[10px]">Pomodoro</span>
          </button>

          <button
            onClick={() => onSelectTab('metricas')}
            className={`flex flex-col items-center py-1.5 px-2 rounded-xl transition-all ${
              currentTab === 'metricas'
                ? 'text-terracotta font-bold scale-105'
                : 'text-coffee-muted font-medium'
            }`}
          >
            <BarChart3 className="w-5 h-5 mb-0.5" />
            <span className="text-[10px]">Gráficos</span>
          </button>

          <button
            onClick={() => onSelectTab('historico')}
            className={`flex flex-col items-center py-1.5 px-2 rounded-xl transition-all ${
              currentTab === 'historico'
                ? 'text-terracotta font-bold scale-105'
                : 'text-coffee-muted font-medium'
            }`}
          >
            <BookOpen className="w-5 h-5 mb-0.5" />
            <span className="text-[10px]">Diário</span>
          </button>
        </div>
      </nav>
    </>
  );
}
