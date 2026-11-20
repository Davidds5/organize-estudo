'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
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
  LogOut,
  ShieldCheck,
  Shield,
  ChevronDown,
  CloudCheck,
  RefreshCw,
} from 'lucide-react';
import { AuthUser } from '@/types';
import { syncQueue, SyncStatus } from '@/lib/sync-queue';

export type TabType = 'dashboard' | 'trilha' | 'timer' | 'metricas' | 'historico' | 'config';

interface NavbarProps {
  currentTab: TabType;
  onSelectTab: (tab: TabType) => void;
  onOpenRegisterModal: () => void;
  totalDays: number;
  completedDays: number;
  todayHours: number;
  user?: AuthUser | null;
  onLogout?: () => void;
}

export function Navbar({
  currentTab,
  onSelectTab,
  onOpenRegisterModal,
  totalDays,
  completedDays,
  todayHours,
  user,
  onLogout,
}: NavbarProps) {
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle');
  const [pendingCount, setPendingCount] = useState(0);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    return syncQueue.subscribe((status, count) => {
      setSyncStatus(status);
      setPendingCount(count);
    });
  }, []);

  const percent = ((completedDays / totalDays) * 100).toFixed(0);

  // Fecha menu ao clicar fora
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsUserMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const getInitials = (name?: string) => {
    if (!name) return 'DS';
    const parts = name.trim().split(' ');
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  const navItems: { tab: TabType; label: string; icon: React.ReactNode }[] = [
    {
      tab: 'dashboard',
      label: 'Início',
      icon: <LayoutDashboard className="w-3.5 h-3.5 shrink-0" />,
    },
    {
      tab: 'trilha',
      label: 'Cronograma',
      icon: <MapPin className="w-3.5 h-3.5 shrink-0" />,
    },
    {
      tab: 'timer',
      label: 'Pomodoro',
      icon: <Timer className="w-3.5 h-3.5 shrink-0" />,
    },
    {
      tab: 'metricas',
      label: 'Progresso',
      icon: <BarChart3 className="w-3.5 h-3.5 shrink-0" />,
    },
    {
      tab: 'historico',
      label: 'Agenda',
      icon: <Calendar className="w-3.5 h-3.5 shrink-0" />,
    },
  ];

  return (
    <>
      {/* =========================================================================
          TOP NAVBAR - ESTRUTURA BLINDADA EM 3 ZONAS
          ========================================================================= */}
      <header data-navbar-top="true" className="sticky top-0 z-40 bg-card/95 backdrop-blur-md border-b border-surface-border">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-14 sm:h-16 landscape:h-12 flex items-center justify-between gap-2 lg:gap-4 pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))]">
          
          {/* ZONA 1: Logo + Nome + Selo 180D (Esquerda, Shrink-0) */}
          <div className="flex items-center gap-2.5 shrink-0 min-w-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-gradient-to-tr from-[#C85A17] to-[#8E3608] flex items-center justify-center text-white shadow-xs shrink-0">
              <Flame className="w-5 h-5 text-[#FAF6F0]" />
            </div>

            <div className="min-w-0 flex flex-col justify-center">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <span className="font-extrabold text-[#1F140E] text-base sm:text-lg tracking-tight whitespace-nowrap">
                  Organize<span className="text-terracotta">Estudo</span>
                </span>
                <span className="inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-terracotta/10 text-terracotta border border-terracotta/20 whitespace-nowrap shrink-0 leading-none">
                  180D
                </span>
              </div>

              {/* Subtítulo: Visível completo em >= 1280px, compacto em 768-1279px, oculto em mobile */}
              <p className="hidden xl:block text-[11px] text-coffee-muted font-medium truncate max-w-[220px]">
                Jornada Fullstack & SaaS Pro • Clovin DEV
              </p>
              <p className="hidden md:block xl:hidden text-[10px] text-coffee-muted font-semibold truncate">
                Clovin DEV
              </p>
            </div>
          </div>

          {/* ZONA 2: Abas de Navegação (Centro Desktop, lg:flex, overflow-x-auto) */}
          <nav className="hidden lg:flex items-center bg-[#F7F3EE] p-1 rounded-2xl border border-coffee/10 gap-1 overflow-x-auto no-scrollbar whitespace-nowrap shrink-0">
            {navItems.map((item) => {
              const isActive = currentTab === item.tab;
              return (
                <button
                  key={item.tab}
                  onClick={() => onSelectTab(item.tab)}
                  title={item.label}
                  className={`rounded-xl text-xs font-bold transition-all duration-200 whitespace-nowrap flex items-center gap-1.5 shrink-0 cursor-pointer press ${
                    isActive
                      ? 'btn-tactile px-3 py-1.5 text-white scale-[1.02]'
                      : 'btn-secondary-tactile px-2 xl:px-3 py-1.5 text-coffee hover-lift'
                  }`}
                >
                  {item.icon}
                  {/* Se ativa, mostra o texto sempre; se inativa, texto aparece em telas >= 1280px */}
                  <span className={isActive ? 'inline' : 'hidden xl:inline'}>
                    {item.label}
                  </span>
                </button>
              );
            })}

            {/* Atalho Configurações */}
            <button
              onClick={() => onSelectTab('config')}
              className={`p-1.5 xl:px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all duration-200 whitespace-nowrap flex items-center gap-1 shrink-0 cursor-pointer press ${
                currentTab === 'config' ? 'btn-tactile text-white scale-[1.02]' : 'btn-secondary-tactile text-coffee hover-lift'
              }`}
              title="Ajustes & Backup"
            >
              <Settings className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden xl:inline">Ajustes</span>
            </button>
          </nav>

          {/* ZONA 3: Status & Ações & Perfil (Direita, Shrink-0, whitespace-nowrap) */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            {/* Pill de Status de Sincronização na Nuvem */}
            {syncStatus !== 'idle' && (
              <button
                type="button"
                onClick={() => {
                  if (syncStatus === 'error') {
                    syncQueue.processQueue();
                  }
                }}
                className={`flex items-center gap-1.5 px-2 sm:px-2.5 py-1 rounded-xl text-xs font-bold border transition-all ${
                  syncStatus === 'saving'
                    ? 'bg-amber-500/10 border-amber-500/30 text-amber-800'
                    : syncStatus === 'saved'
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-800'
                    : 'bg-red-500/10 border-red-500/30 text-red-800 hover:bg-red-500/20 cursor-pointer animate-pulse'
                }`}
                title={syncStatus === 'error' ? 'Falha de rede. Clique para sincronizar agora.' : 'Status de sincronização'}
              >
                {syncStatus === 'saving' && (
                  <>
                    <div className="w-2.5 h-2.5 border-2 border-amber-600 border-t-transparent rounded-full animate-spin shrink-0" />
                    <span className="hidden xs:inline">Salvando...</span>
                  </>
                )}
                {syncStatus === 'saved' && (
                  <>
                    <CloudCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span className="hidden xs:inline">Salvo ✓</span>
                  </>
                )}
                {syncStatus === 'error' && (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 text-red-600 shrink-0" />
                    <span>{pendingCount > 0 ? `${pendingCount} pendente(s)` : 'Tentar de novo'}</span>
                  </>
                )}
              </button>
            )}

            {/* Pill de Dias & Horas (Sem quebra em nenhuma tela) */}
            <div className="flex items-center gap-1.5 bg-canvas px-2 sm:px-2.5 py-1.5 rounded-xl border border-surface-border text-xs shrink-0 whitespace-nowrap">
              <Calendar className="w-3.5 h-3.5 text-terracotta shrink-0" />
              
              {/* < 640px: compacto */}
              <span className="sm:hidden font-mono font-bold text-coffee tabular-nums text-xs">
                {completedDays}/{totalDays}d
              </span>

              {/* 640px a 1279px: intermediário em 1 linha */}
              <span className="hidden sm:inline xl:hidden font-mono font-bold text-coffee tabular-nums text-xs">
                {completedDays}/{totalDays} · {todayHours.toFixed(1)}h
              </span>

              {/* >= 1280px: completo */}
              <span className="hidden xl:inline font-mono font-bold text-coffee tabular-nums text-xs">
                {completedDays}/{totalDays}d <span className="text-coffee-faint font-normal">({percent}%)</span> · <span className="text-terracotta font-semibold">{todayHours.toFixed(1)}h hoje</span>
              </span>
            </div>

            {/* Botão Registrar Estudo (No topo para tablets e desktops) */}
            <button
              onClick={onOpenRegisterModal}
              className="btn-tactile p-2 xl:px-3.5 xl:py-1.5 rounded-xl text-xs font-bold hidden sm:inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              title="Registrar Estudo Hoje"
            >
              <PlusCircle className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden xl:inline">Registrar</span>
            </button>

            {/* Avatar / Dropdown de Usuário */}
            <div className="relative shrink-0" ref={menuRef}>
              <button
                onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                className="flex items-center gap-1 p-1 sm:p-1.5 rounded-xl border border-surface-border bg-canvas hover:border-terracotta/40 transition-all cursor-pointer shrink-0"
                title={user?.name || "Minha Conta"}
              >
                <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-terracotta/15 text-terracotta flex items-center justify-center font-bold text-xs shrink-0">
                  {getInitials(user?.displayName || user?.name)}
                </div>
                <ChevronDown size={13} className="text-coffee-muted hidden xl:block shrink-0" />
              </button>

              {/* Dropdown Menu */}
              {isUserMenuOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-card border border-surface-border rounded-2xl shadow-tactile p-2 z-50 animate-in fade-in slide-in-from-top-2">
                  <div className="px-3 py-2 border-b border-surface-border/60">
                    <p className="font-bold text-xs text-coffee truncate">
                      {user?.displayName || user?.name || "David Silva"}
                    </p>
                    <p className="text-[11px] text-coffee-muted truncate">
                      {user?.email || "david@clovin.dev"}
                    </p>
                  </div>

                  <div className="py-1">
                    <button
                      onClick={() => {
                        setIsUserMenuOpen(false);
                        onSelectTab('config');
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold text-coffee hover:bg-canvas rounded-xl transition-colors text-left cursor-pointer"
                    >
                      <Settings size={14} className="text-coffee-muted" />
                      Configurações & Backup
                    </button>

                    {user?.role === 'ADMIN' && (
                      <Link
                        href="/admin"
                        onClick={() => setIsUserMenuOpen(false)}
                        className="w-full flex items-center gap-2 px-3 py-2 text-xs font-bold text-terracotta hover:bg-terracotta/10 rounded-xl transition-colors text-left"
                      >
                        <Shield size={14} className="text-terracotta" />
                        Painel Master Admin
                      </Link>
                    )}

                    <Link
                      href="/termos"
                      onClick={() => setIsUserMenuOpen(false)}
                      className="w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold text-coffee hover:bg-canvas rounded-xl transition-colors text-left"
                    >
                      <BookOpen size={14} className="text-coffee-muted" />
                      Termos de Uso
                    </Link>

                    <Link
                      href="/privacidade"
                      onClick={() => setIsUserMenuOpen(false)}
                      className="w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold text-coffee hover:bg-canvas rounded-xl transition-colors text-left"
                    >
                      <ShieldCheck size={14} className="text-coffee-muted" />
                      Privacidade & LGPD
                    </Link>
                  </div>

                  {onLogout && (
                    <div className="pt-1 border-t border-surface-border/60">
                      <button
                        onClick={() => {
                          setIsUserMenuOpen(false);
                          onLogout();
                        }}
                        className="w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-500/10 rounded-xl transition-colors text-left cursor-pointer"
                      >
                        <LogOut size={14} />
                        Sair da Conta
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* =========================================================================
          BOTTOM NAVBAR - MOBILE FIRST FIXED BAR (5 ABAS PRINCIPAIS)
          ========================================================================= */}
      <nav
        data-navbar-bottom="true"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-card/95 backdrop-blur-lg border-t border-surface-border px-1 py-1 landscape:py-0.5 pb-safe shadow-lg select-none pl-[max(0.25rem,env(safe-area-inset-left))] pr-[max(0.25rem,env(safe-area-inset-right))] transition-all"
        aria-label="Navegação inferior mobile"
      >
        <div className="flex items-center justify-around max-w-md mx-auto">
          {navItems.map((item) => {
            const isActive = currentTab === item.tab;
            return (
              <button
                key={item.tab}
                onClick={() => onSelectTab(item.tab)}
                className={`bottom-nav-item flex flex-col items-center justify-center py-1 landscape:py-0.5 px-1.5 rounded-xl min-h-[44px] landscape:min-h-[40px] min-w-[48px] cursor-pointer transition-colors ${
                  isActive
                    ? 'text-terracotta font-bold'
                    : 'text-coffee-muted font-medium hover:text-coffee'
                }`}
                aria-current={isActive ? 'page' : undefined}
              >
                <span
                  className={`w-5 h-5 flex items-center justify-center mb-0.5 transition-transform duration-150 ease-out ${
                    isActive ? '-translate-y-[2px] scale-110 text-terracotta' : ''
                  }`}
                >
                  {item.icon}
                </span>
                <span
                  className={`text-[10px] leading-tight whitespace-nowrap transition-colors duration-150 ${
                    isActive ? 'font-extrabold text-terracotta' : 'font-semibold'
                  }`}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
