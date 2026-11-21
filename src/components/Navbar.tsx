'use client';

import React, { useState, useRef, useEffect, useMemo } from 'react';
import Link from 'next/link';
import {
  LayoutDashboard,
  MapPin,
  Timer,
  BarChart3,
  Calendar,
  Settings,
  PlusCircle,
  Flame,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  LogOut,
  ShieldCheck,
  Shield,
  BookOpen,
  CloudCheck,
  RefreshCw,
  HelpCircle,
} from 'lucide-react';
import { AuthUser } from '@/types';
import { syncQueue, SyncStatus } from '@/lib/sync-queue';

export type TabType = 'dashboard' | 'trilha' | 'timer' | 'metricas' | 'historico' | 'config';

export interface NavbarProps {
  currentTab: TabType;
  onSelectTab: (tab: TabType) => void;
  onOpenRegisterModal: () => void;
  totalDays: number;
  completedDays: number;
  todayHours: number;
  user?: AuthUser | null;
  onLogout?: () => void;
  onOpenTutorial?: () => void;
  hasActiveTimer?: boolean;
  hasOverdueTasks?: boolean;
  isSidebarCollapsed?: boolean;
  onToggleSidebar?: (collapsed: boolean) => void;
}

const tabTitles: Record<TabType, { title: string; subtitle: string }> = {
  dashboard: { title: 'Início', subtitle: 'Visão Geral & Pulso de Hoje' },
  trilha: { title: 'Cronograma', subtitle: 'Módulos & Trilha de Estudos' },
  timer: { title: 'Pomodoro', subtitle: 'Foco Profundo & Intervalos' },
  metricas: { title: 'Progresso', subtitle: 'Gráficos & Estatísticas' },
  historico: { title: 'Agenda', subtitle: 'Planejamento Diário & Histórico' },
  config: { title: 'Ajustes', subtitle: 'Preferências & Backup' },
};

export function Navbar({
  currentTab,
  onSelectTab,
  onOpenRegisterModal,
  totalDays,
  completedDays,
  todayHours,
  user,
  onLogout,
  onOpenTutorial,
  hasActiveTimer = false,
  hasOverdueTasks = false,
  isSidebarCollapsed = false,
  onToggleSidebar,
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

  const percent = totalDays > 0 ? ((completedDays / totalDays) * 100).toFixed(0) : '0';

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

  const navItems = useMemo(
    () => [
      {
        tab: 'dashboard' as TabType,
        label: 'Início',
        icon: LayoutDashboard,
      },
      {
        tab: 'trilha' as TabType,
        label: 'Cronograma',
        icon: MapPin,
      },
      {
        tab: 'timer' as TabType,
        label: 'Pomodoro',
        icon: Timer,
        badge: hasActiveTimer,
      },
      {
        tab: 'metricas' as TabType,
        label: 'Progresso',
        icon: BarChart3,
      },
      {
        tab: 'historico' as TabType,
        label: 'Agenda',
        icon: Calendar,
        badge: hasOverdueTasks,
      },
    ],
    [hasActiveTimer, hasOverdueTasks]
  );

  const activeIndex = navItems.findIndex((item) => item.tab === currentTab);

  return (
    <>
      {/* =========================================================================
          1. DESKTOP SIDEBAR NAV (LATERAL FIXA ≥ 1024px)
          ========================================================================= */}
      <aside
        data-navbar-side="true"
        aria-label="Navegação Lateral Principal"
        className={`hidden lg:flex fixed top-0 left-0 bottom-0 z-40 flex-col bg-[#F7F3EE] border-r border-surface-border transition-all duration-200 ease-in-out select-none ${
          isSidebarCollapsed ? 'w-[72px]' : 'w-[240px]'
        }`}
      >
        {/* Topo da Sidebar: Logo + Botão Colapsar */}
        <div className={`flex items-center h-16 border-b border-surface-border px-3 ${
          isSidebarCollapsed ? 'justify-center' : 'justify-between'
        }`}>
          {!isSidebarCollapsed ? (
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-[#C85A17] to-[#8E3608] flex items-center justify-center text-white shadow-xs shrink-0">
                <Flame className="w-4 h-4 text-[#FAF6F0]" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="font-extrabold text-[#1F140E] text-base tracking-tight whitespace-nowrap">
                    Organize<span className="text-terracotta">Estudo</span>
                  </span>
                  <span className="inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-terracotta/10 text-terracotta border border-terracotta/20 whitespace-nowrap shrink-0 leading-none">
                    180D
                  </span>
                </div>
                <p className="text-[10px] text-coffee-muted font-medium truncate">
                  Clovin DEV
                </p>
              </div>
            </div>
          ) : (
            <div
              className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#C85A17] to-[#8E3608] flex items-center justify-center text-white shadow-xs shrink-0 cursor-pointer"
              onClick={() => onToggleSidebar?.(!isSidebarCollapsed)}
              title="Expandir menu lateral"
            >
              <Flame className="w-4 h-4 text-[#FAF6F0]" />
            </div>
          )}

          <button
            type="button"
            onClick={() => onToggleSidebar?.(!isSidebarCollapsed)}
            className={`p-1.5 rounded-lg text-coffee-muted hover:text-coffee hover:bg-[#EDE4D8] transition-colors cursor-pointer ${
              isSidebarCollapsed ? 'hidden' : 'block'
            }`}
            title={isSidebarCollapsed ? 'Expandir barra lateral' : 'Recolher barra lateral'}
            aria-label={isSidebarCollapsed ? 'Expandir barra lateral' : 'Recolher barra lateral'}
          >
            {isSidebarCollapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
          </button>
        </div>

        {/* Botão Primário: Registrar Estudo */}
        <div className="p-3">
          <button
            type="button"
            onClick={onOpenRegisterModal}
            className={`btn-tactile w-full flex items-center justify-center gap-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              isSidebarCollapsed ? 'h-10 px-0' : 'py-2.5 px-3'
            }`}
            title="Registrar Estudo Hoje"
          >
            <PlusCircle className="w-4 h-4 shrink-0" />
            {!isSidebarCollapsed && <span className="whitespace-nowrap">Registrar</span>}
          </button>
        </div>

        {/* Lista de Navegação Principal (5 Itens Canônicos) */}
        <nav className="flex-1 px-2 py-1 space-y-1 overflow-y-auto no-scrollbar">
          {navItems.map((item) => {
            const isActive = currentTab === item.tab;
            const Icon = item.icon;

            return (
              <button
                key={item.tab}
                type="button"
                onClick={() => onSelectTab(item.tab)}
                aria-current={isActive ? 'page' : undefined}
                className={`nav-sidebar-item relative w-full flex items-center gap-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  isSidebarCollapsed ? 'justify-center h-10 px-0' : 'px-3 py-2.5'
                } ${
                  isActive
                    ? 'bg-white text-terracotta shadow-xs border border-surface-border font-extrabold'
                    : 'text-coffee-muted hover:text-coffee hover:bg-[#FAF6F0]'
                }`}
                title={isSidebarCollapsed ? item.label : undefined}
              >
                {/* Barra indicadora vertical no item ativo */}
                {isActive && (
                  <span className="absolute left-0 top-1.5 bottom-1.5 w-1 bg-terracotta rounded-r-full" />
                )}

                <div className="relative flex items-center justify-center shrink-0">
                  <Icon
                    className={`w-4 h-4 transition-transform ${
                      isActive ? 'text-terracotta scale-110' : 'text-coffee-muted'
                    }`}
                  />
                  {/* Badges discretos */}
                  {item.badge && (
                    <span className="absolute -top-1 -right-1 flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-terracotta opacity-75" />
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-terracotta border border-white" />
                    </span>
                  )}
                </div>

                {!isSidebarCollapsed && (
                  <span className="truncate text-left flex-1">{item.label}</span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Rodapé da Sidebar: Ajustes & Card do Usuário */}
        <div className="p-2 border-t border-surface-border space-y-1.5">
          {/* Item Ajustes (Separado por divisor) */}
          <button
            type="button"
            onClick={() => onSelectTab('config')}
            aria-current={currentTab === 'config' ? 'page' : undefined}
            className={`nav-sidebar-item relative w-full flex items-center gap-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              isSidebarCollapsed ? 'justify-center h-10 px-0' : 'px-3 py-2'
            } ${
              currentTab === 'config'
                ? 'bg-white text-terracotta shadow-xs border border-surface-border font-extrabold'
                : 'text-coffee-muted hover:text-coffee hover:bg-[#FAF6F0]'
            }`}
            title="Ajustes & Backup"
          >
            {currentTab === 'config' && (
              <span className="absolute left-0 top-1.5 bottom-1.5 w-1 bg-terracotta rounded-r-full" />
            )}
            <Settings
              className={`w-4 h-4 shrink-0 ${
                currentTab === 'config' ? 'text-terracotta' : 'text-coffee-muted'
              }`}
            />
            {!isSidebarCollapsed && <span>Ajustes</span>}
          </button>

          {/* Card Compacto do Usuário */}
          <div
            className={`flex items-center rounded-xl bg-white/80 border border-surface-border p-1.5 ${
              isSidebarCollapsed ? 'justify-center' : 'justify-between gap-2'
            }`}
          >
            <div
              className="flex items-center gap-2 overflow-hidden cursor-pointer"
              onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
              title={user?.displayName || user?.name || 'Perfil'}
            >
              <div className="w-7 h-7 rounded-lg bg-terracotta/15 text-terracotta flex items-center justify-center font-bold text-xs shrink-0">
                {getInitials(user?.displayName || user?.name)}
              </div>
              {!isSidebarCollapsed && (
                <div className="truncate text-left text-xs min-w-0">
                  <p className="font-bold text-coffee truncate leading-tight">
                    {user?.displayName || user?.name || 'Clovin'}
                  </p>
                  <p className="text-[10px] text-coffee-muted font-mono tabular-nums leading-tight">
                    {completedDays}/{totalDays}d · {todayHours.toFixed(1)}h
                  </p>
                </div>
              )}
            </div>

            {!isSidebarCollapsed && onLogout && (
              <button
                type="button"
                onClick={onLogout}
                className="p-1 text-coffee-muted hover:text-red-700 hover:bg-red-500/10 rounded-lg transition-colors cursor-pointer shrink-0"
                title="Sair da Conta"
                aria-label="Sair da Conta"
              >
                <LogOut size={15} />
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* =========================================================================
          2. TOP HEADER (ENXUTO NO MOBILE / ORIENTAÇÃO NO DESKTOP)
          ========================================================================= */}
      <header
        data-navbar-top="true"
        className="sticky top-0 z-30 bg-card/95 backdrop-blur-md border-b border-surface-border"
      >
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-14 sm:h-16 landscape:h-12 flex items-center justify-between gap-2 pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))]">
          {/* LADO ESQUERDO: Mobile mostra Logo; Desktop mostra Título da Seção Atual */}
          <div className="flex items-center gap-2.5 min-w-0">
            {/* Mobile/Tablet (< 1024px): Logo + Selo 180D */}
            <div className="flex items-center gap-2 lg:hidden">
              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-2xl bg-gradient-to-tr from-[#C85A17] to-[#8E3608] flex items-center justify-center text-white shadow-xs shrink-0">
                <Flame className="w-4 h-4 sm:w-5 sm:h-5 text-[#FAF6F0]" />
              </div>
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold text-[#1F140E] text-base tracking-tight whitespace-nowrap">
                  Organize<span className="text-terracotta">Estudo</span>
                </span>
                <span className="inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-terracotta/10 text-terracotta border border-terracotta/20 whitespace-nowrap shrink-0 leading-none">
                  180D
                </span>
              </div>
            </div>

            {/* Desktop (≥ 1024px): Título & Subtítulo da Página Atual */}
            <div className="hidden lg:flex flex-col justify-center">
              <h1 className="text-base font-extrabold text-[#1F140E] tracking-tight leading-tight">
                {tabTitles[currentTab]?.title || 'OrganizeEstudo'}
              </h1>
              <p className="text-[11px] text-coffee-muted font-medium leading-tight">
                {tabTitles[currentTab]?.subtitle || 'Jornada 180 Dias Clovin DEV'}
              </p>
            </div>
          </div>

          {/* LADO DIREITO: Status de Sincronização + Contador 33/180 + Registrar (Tablet) + Avatar */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {/* Pill de Sincronização na Nuvem */}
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

            {/* Pill de Dias & Horas */}
            <div className="flex items-center gap-1.5 bg-canvas px-2 sm:px-2.5 py-1.5 rounded-xl border border-surface-border text-xs shrink-0 whitespace-nowrap">
              <Calendar className="w-3.5 h-3.5 text-terracotta shrink-0" />
              <span className="sm:hidden font-mono font-bold text-coffee tabular-nums text-xs">
                {completedDays}/{totalDays}d
              </span>
              <span className="hidden sm:inline xl:hidden font-mono font-bold text-coffee tabular-nums text-xs">
                {completedDays}/{totalDays} · {todayHours.toFixed(1)}h
              </span>
              <span className="hidden xl:inline font-mono font-bold text-coffee tabular-nums text-xs">
                {completedDays}/{totalDays}d <span className="text-coffee-faint font-normal">({percent}%)</span> · <span className="text-terracotta font-semibold">{todayHours.toFixed(1)}h hoje</span>
              </span>
            </div>

            {/* Botão Registrar no Topo (Visível em Tablet sm a lg; no mobile vira FAB, no desktop fica na sidebar) */}
            <button
              type="button"
              onClick={onOpenRegisterModal}
              className="btn-tactile p-2 rounded-xl text-xs font-bold hidden sm:inline-flex lg:hidden items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              title="Registrar Estudo Hoje"
            >
              <PlusCircle className="w-3.5 h-3.5 shrink-0" />
              <span>Registrar</span>
            </button>

            {/* Avatar & Menu Dropdown */}
            <div className="relative shrink-0" ref={menuRef}>
              <button
                type="button"
                onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                className="flex items-center gap-1 p-1 sm:p-1.5 rounded-xl border border-surface-border bg-canvas hover:border-terracotta/40 transition-all cursor-pointer shrink-0"
                title={user?.displayName || user?.name || 'Minha Conta'}
                aria-label="Abrir menu do usuário"
                aria-expanded={isUserMenuOpen}
              >
                <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-terracotta/15 text-terracotta flex items-center justify-center font-bold text-xs shrink-0">
                  {getInitials(user?.displayName || user?.name)}
                </div>
                <ChevronDown size={13} className="text-coffee-muted hidden sm:block shrink-0" />
              </button>

              {/* Dropdown Menu Unificado (Com Ajustes, Tutorial e Logout) */}
              {isUserMenuOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-card border border-surface-border rounded-2xl shadow-tactile p-2 z-50 animate-in fade-in slide-in-from-top-2">
                  <div className="px-3 py-2 border-b border-surface-border/60">
                    <p className="font-bold text-xs text-coffee truncate">
                      {user?.displayName || user?.name || 'David Silva'}
                    </p>
                    <p className="text-[11px] text-coffee-muted truncate">
                      {user?.email || 'david@clovin.dev'}
                    </p>
                  </div>

                  <div className="py-1">
                    <button
                      type="button"
                      onClick={() => {
                        setIsUserMenuOpen(false);
                        onSelectTab('config');
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold text-coffee hover:bg-canvas rounded-xl transition-colors text-left cursor-pointer"
                    >
                      <Settings size={14} className="text-coffee-muted" />
                      Ajustes & Backup
                    </button>

                    {onOpenTutorial && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsUserMenuOpen(false);
                          onOpenTutorial();
                        }}
                        className="w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold text-coffee hover:bg-canvas rounded-xl transition-colors text-left cursor-pointer"
                      >
                        <HelpCircle size={14} className="text-coffee-muted" />
                        Como Usar (Tutorial)
                      </button>
                    )}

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
                        type="button"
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
          3. MOBILE & TABLET BOTTOM NAVBAR (< 1024px)
          ========================================================================= */}
      <nav
        data-navbar-bottom="true"
        aria-label="Navegação inferior mobile"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-card/95 backdrop-blur-md border-t border-surface-border px-1 pb-[env(safe-area-inset-bottom,0px)] shadow-lg select-none pl-[max(0.25rem,env(safe-area-inset-left))] pr-[max(0.25rem,env(safe-area-inset-right))] transition-transform duration-200"
      >
        <div className="relative flex items-center justify-around max-w-md mx-auto h-16 landscape:h-12">
          {/* Indicador deslizante superior */}
          {activeIndex !== -1 && (
            <div
              className="nav-indicator-pill"
              style={{
                left: `${activeIndex * 20 + 10}%`,
                transform: 'translateX(-50%)',
              }}
            />
          )}

          {navItems.map((item) => {
            const isActive = currentTab === item.tab;
            const Icon = item.icon;

            return (
              <button
                key={item.tab}
                type="button"
                onClick={() => onSelectTab(item.tab)}
                className={`nav-touch-item bottom-nav-item flex flex-col items-center justify-center flex-1 h-full py-1 landscape:py-0.5 px-1 min-h-[44px] landscape:min-h-[40px] cursor-pointer transition-colors ${
                  isActive ? 'text-terracotta font-extrabold' : 'text-coffee-muted font-medium hover:text-coffee'
                }`}
                aria-current={isActive ? 'page' : undefined}
                title={item.label}
              >
                <div className="relative flex items-center justify-center w-6 h-6 mb-0.5">
                  <Icon
                    className={`w-5 h-5 transition-transform duration-150 ${
                      isActive ? 'scale-110 text-terracotta' : 'text-coffee-muted'
                    }`}
                  />
                  {/* Badges de Status Discretos */}
                  {item.badge && (
                    <span className="absolute -top-0.5 -right-0.5 flex h-2.5 w-2.5">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-terracotta opacity-75" />
                      <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-terracotta border-2 border-card" />
                    </span>
                  )}
                </div>

                <span
                  className={`text-[10px] leading-tight whitespace-nowrap landscape:hidden ${
                    isActive ? 'font-extrabold text-terracotta' : 'font-semibold text-coffee-muted'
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
