'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import {
  Users,
  Shield,
  ShieldAlert,
  ArrowLeft,
  RefreshCw,
  Search,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Flame,
  KeyRound,
  Trash2,
  UserX,
  UserCheck,
  Eye,
  Copy,
  Check,
  X,
  BarChart2,
  Lock,
} from 'lucide-react';

export interface AdminUserItem {
  id: string;
  name: string;
  displayName: string;
  email: string;
  role: string;
  status: string;
  baseDays: number;
  showInRanking: boolean;
  targetDays: number;
  createdAt: string;
  lastRecordDate: string | null;
  totalHours: number;
  recordsCount: number;
  tasksCount: number;
  isActive7d: boolean;
  isCurrentAdmin: boolean;
}

export interface AdminLogItem {
  id: string;
  adminEmail: string;
  action: string;
  targetEmail: string | null;
  details: string | null;
  ipAddress: string | null;
  createdAt: string;
}

export interface RankingReportItem {
  id: string;
  reporterId: string;
  reportedId: string;
  reportedName: string;
  reason: string;
  status: string;
  createdAt: string;
}

interface AdminDashboardClientProps {
  currentAdminEmail: string;
}

export function AdminDashboardClient({ currentAdminEmail }: AdminDashboardClientProps) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Dados carregados da API
  const [metrics, setMetrics] = useState<any>(null);
  const [users, setUsers] = useState<AdminUserItem[]>([]);
  const [logs, setLogs] = useState<AdminLogItem[]>([]);
  const [reports, setReports] = useState<RankingReportItem[]>([]);
  const [registrationsChart, setRegistrationsChart] = useState<any[]>([]);

  // Filtros & Paginação
  const [activeTab, setActiveTab] = useState<'users' | 'ranking' | 'audit'>('users');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'SUSPENDED' | 'ADMIN' | 'RANKING'>('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 8;

  // Modais de Ação
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    description: string;
    actionType: string;
    targetUser?: AdminUserItem;
    danger?: boolean;
  }>({ isOpen: false, title: '', description: '', actionType: '' });

  const [tempPasswordModal, setTempPasswordModal] = useState<{
    isOpen: boolean;
    userEmail: string;
    tempPass: string;
  }>({ isOpen: false, userEmail: '', tempPass: '' });

  const [detailsModalUser, setDetailsModalUser] = useState<AdminUserItem | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [actionSuccessMessage, setActionSuccessMessage] = useState<string | null>(null);
  const [copiedPass, setCopiedPass] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/metrics');
      if (!res.ok) {
        throw new Error('Falha ao carregar métricas administrativas');
      }
      const data = await res.json();
      if (data.ok && data.metrics) {
        setMetrics(data.metrics);
        setUsers(data.metrics.users || []);
        setLogs(data.metrics.recentLogs || []);
        setReports(data.metrics.reports || []);
        setRegistrationsChart(data.metrics.registrationsByDay || []);
      }
    } catch (err: any) {
      setError(err.message || 'Erro ao comunicar com o servidor');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Executar Ação Administrativa
  const handleExecuteAction = async () => {
    if (!confirmModal.targetUser) return;
    setActionLoading(true);

    try {
      const res = await fetch('/api/admin/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: confirmModal.actionType,
          targetUserId: confirmModal.targetUser.id,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Erro ao processar ação');
      }

      setConfirmModal({ isOpen: false, title: '', description: '', actionType: '' });

      if (confirmModal.actionType === 'RESET_PASSWORD' && data.tempPassword) {
        setTempPasswordModal({
          isOpen: true,
          userEmail: confirmModal.targetUser.email,
          tempPass: data.tempPassword,
        });
      } else {
        setActionSuccessMessage('Ação executada com sucesso!');
        setTimeout(() => setActionSuccessMessage(null), 3000);
      }

      // Recarrega lista
      await fetchData();
    } catch (err: any) {
      alert(`Erro: ${err.message}`);
    } finally {
      setActionLoading(false);
    }
  };

  // Filtragem de Usuários
  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      // Filtro de texto
      const matchesSearch =
        u.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        u.displayName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        u.email.toLowerCase().includes(searchTerm.toLowerCase());

      if (!matchesSearch) return false;

      // Filtro segmentado
      if (statusFilter === 'ACTIVE' && u.status !== 'ACTIVE') return false;
      if (statusFilter === 'SUSPENDED' && u.status !== 'SUSPENDED') return false;
      if (statusFilter === 'ADMIN' && u.role !== 'ADMIN') return false;
      if (statusFilter === 'RANKING' && !u.showInRanking) return false;

      return true;
    });
  }, [users, searchTerm, statusFilter]);

  // Paginação
  const totalPages = Math.ceil(filteredUsers.length / pageSize) || 1;
  const paginatedUsers = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredUsers.slice(start, start + pageSize);
  }, [filteredUsers, currentPage]);

  const maxChartCount = useMemo(() => {
    return Math.max(...registrationsChart.map((d) => d.count), 4);
  }, [registrationsChart]);

  return (
    <div className="min-h-screen bg-[#F7F3EE] text-[#1F140E] p-4 sm:p-8 font-sans">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* =========================================================================
            TOPO MASTER (PADRÃO CLOVIN FINANÇAS)
            ========================================================================= */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-[#FFFFFF] p-5 rounded-3xl border border-[#E2D7CB] shadow-xs">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="p-2.5 rounded-xl bg-[#FAF6F0] hover:bg-[#E2D7CB]/50 text-[#5C453B] transition-colors"
              title="Voltar ao OrganizeEstudo"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-black text-[#1F140E] tracking-tight">
                  Painel Master • OrganizeEstudo
                </h1>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-[#C85A17]/10 text-[#C85A17] border border-[#C85A17]/20">
                  Dono do SaaS
                </span>
              </div>
              <p className="text-xs text-[#8D7B70] mt-0.5">
                Sessão ativa: <strong className="font-mono text-[#5C453B]">{currentAdminEmail}</strong> • Moderação e gestão de alunos da comunidade.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-center">
            <button
              onClick={fetchData}
              disabled={loading}
              className="btn-secondary-tactile px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 text-[#5C453B] cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Atualizar</span>
            </button>
          </div>
        </div>

        {/* Mensagem de Erro */}
        {error && (
          <div className="p-3 bg-rose-50 border border-rose-300 rounded-2xl text-xs font-bold text-rose-800 flex items-center gap-2">
            <AlertTriangle size={16} />
            {error}
          </div>
        )}

        {/* Mensagem de Sucesso Flutuante */}
        {actionSuccessMessage && (
          <div className="p-3 bg-emerald-50 border border-emerald-300 rounded-2xl text-xs font-bold text-emerald-800 flex items-center gap-2 animate-in fade-in">
            <CheckCircle2 size={16} />
            {actionSuccessMessage}
          </div>
        )}

        {/* =========================================================================
            KPI CARDS (MÉTRICAS EXECUTIVAS)
            ========================================================================= */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {/* Card 1: Total de Usuários */}
          <div className="bg-[#FFFFFF] p-4 sm:p-5 rounded-2xl border border-[#E2D7CB] shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs text-[#8D7B70]">
              <span className="font-bold flex items-center gap-1.5">
                <Users className="w-4 h-4 text-[#C85A17]" />
                Total de Alunos
              </span>
              <span className="text-[10px] bg-[#C85A17]/10 text-[#C85A17] font-extrabold px-1.5 py-0.5 rounded-md">
                +{metrics?.overview?.newLast7Days || 0} na semana
              </span>
            </div>
            <div className="my-2">
              <span className="text-2xl sm:text-3xl font-black font-mono text-[#1F140E]">
                {metrics?.overview?.total || 0}
              </span>
            </div>
            <span className="text-[11px] text-[#8D7B70]">
              {metrics?.overview?.newLast30Days || 0} novos nos últimos 30 dias
            </span>
          </div>

          {/* Card 2: Usuários Ativos */}
          <div className="bg-[#FFFFFF] p-4 sm:p-5 rounded-2xl border border-[#E2D7CB] shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs text-[#8D7B70]">
              <span className="font-bold flex items-center gap-1.5">
                <Flame className="w-4 h-4 text-amber-600" />
                Alunos Ativos (7d)
              </span>
              <span className="text-[10px] bg-emerald-50 text-emerald-800 font-bold px-1.5 py-0.5 rounded-md border border-emerald-200">
                Foco Real
              </span>
            </div>
            <div className="my-2">
              <span className="text-2xl sm:text-3xl font-black font-mono text-emerald-800">
                {metrics?.overview?.activeLast7Days || 0}
              </span>
            </div>
            <span className="text-[11px] text-[#8D7B70]">
              Com pelo menos 1 registro nos últimos 7 dias
            </span>
          </div>

          {/* Card 3: Volume de Estudo */}
          <div className="bg-[#FFFFFF] p-4 sm:p-5 rounded-2xl border border-[#E2D7CB] shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs text-[#8D7B70]">
              <span className="font-bold flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-[#A25265]" />
                Volume de Horas
              </span>
              <span className="text-[10px] font-mono text-[#8D7B70]">
                {metrics?.studyVolume?.totalRecords || 0} sessões
              </span>
            </div>
            <div className="my-2">
              <span className="text-2xl sm:text-3xl font-black font-mono text-[#C85A17]">
                {metrics?.studyVolume?.totalHours || 0}h
              </span>
            </div>
            <span className="text-[11px] text-[#8D7B70]">
              Total de horas líquidas registradas no SaaS
            </span>
          </div>

          {/* Card 4: Ranking Opt-in */}
          <div className="bg-[#FFFFFF] p-4 sm:p-5 rounded-2xl border border-[#E2D7CB] shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs text-[#8D7B70]">
              <span className="font-bold flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4 text-purple-700" />
                No Ranking
              </span>
              <span className="text-[10px] bg-purple-50 text-purple-800 font-bold px-1.5 py-0.5 rounded-md">
                Opt-in
              </span>
            </div>
            <div className="my-2">
              <span className="text-2xl sm:text-3xl font-black font-mono text-purple-900">
                {metrics?.overview?.rankingCount || 0}
              </span>
            </div>
            <span className="text-[11px] text-[#8D7B70]">
              {metrics?.overview?.adminsCount || 1} administradores no total
            </span>
          </div>
        </div>

        {/* =========================================================================
            GRÁFICO DE NOVOS CADASTROS (ÚLTIMOS 14 DIAS)
            ========================================================================= */}
        <div className="bg-[#FFFFFF] p-5 rounded-3xl border border-[#E2D7CB] shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BarChart2 className="w-4 h-4 text-[#C85A17]" />
              <h2 className="text-sm font-bold text-[#1F140E]">
                Cadastros Diários de Novos Alunos (Últimos 14 Dias)
              </h2>
            </div>
            <span className="text-[11px] font-mono text-[#8D7B70]">
              Pico: {maxChartCount} cadastros/dia
            </span>
          </div>

          <div className="h-28 flex items-end justify-between gap-1 sm:gap-2 pt-4 px-2 border-b border-[#E2D7CB]/60">
            {registrationsChart.map((item, idx) => {
              const heightPct = Math.max(item.count > 0 ? 15 : 4, (item.count / maxChartCount) * 100);
              return (
                <div key={idx} className="flex-1 flex flex-col items-center gap-1 h-full justify-end group">
                  <span className="text-[9px] font-mono text-[#8D7B70] group-hover:text-[#C85A17] font-bold">
                    {item.count > 0 ? item.count : ''}
                  </span>
                  <div
                    className={`w-full max-w-[28px] rounded-t-md transition-all ${
                      item.count > 0 ? 'bg-[#C85A17] group-hover:bg-[#8E3608]' : 'bg-[#E2D7CB]/60'
                    }`}
                    style={{ height: `${heightPct}%` }}
                    title={`${item.dateStr}: ${item.count} novos alunos`}
                  />
                  <span className="text-[9px] font-mono text-[#8D7B70] truncate">
                    {item.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* =========================================================================
            ABAS TÁTEIS: USUÁRIOS | MODERAÇÃO RANKING | AUDITORIA
            ========================================================================= */}
        <div className="bg-[#FFFFFF] rounded-3xl border border-[#E2D7CB] shadow-xs p-5 sm:p-6 space-y-5">
          {/* Menu de Abas */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2D7CB]/60 pb-4">
            <div className="inline-flex items-center bg-[#F7F3EE] p-1 rounded-2xl border border-[#E2D7CB] gap-1">
              <button
                onClick={() => {
                  setActiveTab('users');
                  setCurrentPage(1);
                }}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeTab === 'users' ? 'btn-tactile text-white' : 'text-[#8D7B70] hover:text-[#1F140E]'
                }`}
              >
                Alunos ({filteredUsers.length})
              </button>

              <button
                onClick={() => setActiveTab('ranking')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeTab === 'ranking' ? 'btn-tactile text-white' : 'text-[#8D7B70] hover:text-[#1F140E]'
                }`}
              >
                Moderação do Ranking ({metrics?.overview?.rankingCount || 0})
              </button>

              <button
                onClick={() => setActiveTab('audit')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeTab === 'audit' ? 'btn-tactile text-white' : 'text-[#8D7B70] hover:text-[#1F140E]'
                }`}
              >
                Log de Auditoria ({logs.length})
              </button>
            </div>

            {/* Controles da Aba de Usuários: Busca & Filtro */}
            {activeTab === 'users' && (
              <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                <div className="relative flex-1 sm:w-60">
                  <Search size={14} className="absolute left-3 top-2.5 text-[#8D7B70]" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => {
                      setSearchTerm(e.target.value);
                      setCurrentPage(1);
                    }}
                    placeholder="Buscar por nome ou e-mail..."
                    className="w-full pl-8 pr-3 py-1.5 bg-[#FAF6F0] rounded-xl border border-[#E2D7CB] text-xs text-[#1F140E] placeholder:text-[#8D7B70]"
                  />
                </div>

                <select
                  value={statusFilter}
                  onChange={(e: any) => {
                    setStatusFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="px-2.5 py-1.5 bg-[#FAF6F0] rounded-xl border border-[#E2D7CB] text-xs font-semibold text-[#1F140E]"
                >
                  <option value="ALL">Todos os Alunos</option>
                  <option value="ACTIVE">Apenas Ativos</option>
                  <option value="SUSPENDED">Apenas Suspensos</option>
                  <option value="ADMIN">Apenas Admins</option>
                  <option value="RANKING">Participantes do Ranking</option>
                </select>
              </div>
            )}
          </div>

          {/* =====================================================================
              CONTEÚDO DA ABA 1: LISTA DE USUÁRIOS
              ===================================================================== */}
          {activeTab === 'users' && (
            <div className="space-y-4">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#E2D7CB] text-[#8D7B70] uppercase font-bold text-[10px] tracking-wider">
                      <th className="pb-3 px-2">Aluno</th>
                      <th className="pb-3 px-2">E-mail</th>
                      <th className="pb-3 px-2">Status</th>
                      <th className="pb-3 px-2">Papel</th>
                      <th className="pb-3 px-2">Ranking</th>
                      <th className="pb-3 px-2">Horas Totais</th>
                      <th className="pb-3 px-2">Último Estudo</th>
                      <th className="pb-3 px-2 text-right">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2D7CB]/60">
                    {paginatedUsers.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="py-8 text-center text-[#8D7B70]">
                          Nenhum aluno encontrado para os filtros selecionados.
                        </td>
                      </tr>
                    ) : (
                      paginatedUsers.map((u) => (
                        <tr key={u.id} className="hover:bg-[#FAF6F0]/60 transition-colors">
                          {/* Aluno / Nome */}
                          <td className="py-3 px-2">
                            <div>
                              <span className="font-bold text-[#1F140E] block">
                                {u.displayName}
                              </span>
                              <span className="text-[10px] text-[#8D7B70]">
                                {u.name} {u.isCurrentAdmin && '(Você)'}
                              </span>
                            </div>
                          </td>

                          {/* E-mail */}
                          <td className="py-3 px-2 font-mono text-[11px] text-[#5C453B]">
                            {u.email}
                          </td>

                          {/* Status */}
                          <td className="py-3 px-2">
                            {u.status === 'ACTIVE' ? (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                                Ativo
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-800 border border-rose-200">
                                Suspenso
                              </span>
                            )}
                          </td>

                          {/* Papel */}
                          <td className="py-3 px-2">
                            {u.role === 'ADMIN' ? (
                              <span className="px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-[#C85A17]/10 text-[#C85A17] border border-[#C85A17]/20 flex items-center gap-1 w-fit">
                                <Shield size={10} />
                                ADMIN
                              </span>
                            ) : (
                              <span className="text-[11px] text-[#8D7B70]">Aluno</span>
                            )}
                          </td>

                          {/* Ranking */}
                          <td className="py-3 px-2">
                            {u.showInRanking ? (
                              <span className="text-emerald-700 font-bold text-[11px] flex items-center gap-1">
                                <Check size={12} /> Sim
                              </span>
                            ) : (
                              <span className="text-[#8D7B70] text-[11px]">Não</span>
                            )}
                          </td>

                          {/* Horas Totais */}
                          <td className="py-3 px-2 font-mono font-bold text-[#1F140E]">
                            {u.totalHours}h
                            <span className="text-[10px] text-[#8D7B70] block font-normal">
                              {u.recordsCount} registros
                            </span>
                          </td>

                          {/* Último Estudo */}
                          <td className="py-3 px-2 font-mono text-[11px] text-[#8D7B70]">
                            {u.lastRecordDate || 'Sem registros'}
                          </td>

                          {/* Ações */}
                          <td className="py-3 px-2 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              {/* Ver Detalhes */}
                              <button
                                onClick={() => setDetailsModalUser(u)}
                                className="p-1.5 rounded-lg bg-[#FAF6F0] hover:bg-[#E2D7CB] text-[#5C453B] cursor-pointer"
                                title="Ver detalhes do aluno"
                              >
                                <Eye size={13} />
                              </button>

                              {/* Resetar Senha */}
                              <button
                                onClick={() =>
                                  setConfirmModal({
                                    isOpen: true,
                                    title: 'Resetar Senha do Aluno',
                                    description: `Deseja gerar uma senha temporária aleatória para ${u.displayName} (${u.email})?`,
                                    actionType: 'RESET_PASSWORD',
                                    targetUser: u,
                                  })
                                }
                                className="p-1.5 rounded-lg bg-[#FAF6F0] hover:bg-amber-100 text-amber-800 cursor-pointer"
                                title="Gerar nova senha temporária"
                              >
                                <KeyRound size={13} />
                              </button>

                              {/* Promover / Rebaixar Admin */}
                              {u.role === 'ADMIN' ? (
                                <button
                                  disabled={u.isCurrentAdmin}
                                  onClick={() =>
                                    setConfirmModal({
                                      isOpen: true,
                                      title: 'Remover Permissão de Administrador',
                                      description: `Deseja remover as permissões de admin de ${u.name}?`,
                                      actionType: 'DEMOTE_ADMIN',
                                      targetUser: u,
                                      danger: true,
                                    })
                                  }
                                  className="p-1.5 rounded-lg bg-[#FAF6F0] hover:bg-rose-100 text-rose-800 disabled:opacity-30 cursor-pointer"
                                  title="Rebaixar para aluno comum"
                                >
                                  <Shield size={13} />
                                </button>
                              ) : (
                                <button
                                  onClick={() =>
                                    setConfirmModal({
                                      isOpen: true,
                                      title: 'Promover a Administrador',
                                      description: `Tem certeza que deseja promover ${u.name} a Administrador do OrganizeEstudo?`,
                                      actionType: 'PROMOTE_ADMIN',
                                      targetUser: u,
                                    })
                                  }
                                  className="p-1.5 rounded-lg bg-[#FAF6F0] hover:bg-purple-100 text-purple-800 cursor-pointer"
                                  title="Promover a Admin"
                                >
                                  <Shield size={13} />
                                </button>
                              )}

                              {/* Suspender / Reativar */}
                              {u.status === 'ACTIVE' ? (
                                <button
                                  disabled={u.isCurrentAdmin}
                                  onClick={() =>
                                    setConfirmModal({
                                      isOpen: true,
                                      title: 'Suspender Acesso do Aluno',
                                      description: `O aluno ${u.name} não conseguirá mais fazer login e será removido do ranking imediatamente.`,
                                      actionType: 'SUSPEND_USER',
                                      targetUser: u,
                                      danger: true,
                                    })
                                  }
                                  className="p-1.5 rounded-lg bg-[#FAF6F0] hover:bg-rose-100 text-rose-800 disabled:opacity-30 cursor-pointer"
                                  title="Suspender aluno"
                                >
                                  <UserX size={13} />
                                </button>
                              ) : (
                                <button
                                  onClick={() =>
                                    setConfirmModal({
                                      isOpen: true,
                                      title: 'Reativar Aluno',
                                      description: `Deseja desbloquear o acesso de ${u.name}?`,
                                      actionType: 'REACTIVATE_USER',
                                      targetUser: u,
                                    })
                                  }
                                  className="p-1.5 rounded-lg bg-[#FAF6F0] hover:bg-emerald-100 text-emerald-800 cursor-pointer"
                                  title="Reativar aluno"
                                >
                                  <UserCheck size={13} />
                                </button>
                              )}

                              {/* Excluir Conta */}
                              <button
                                disabled={u.isCurrentAdmin}
                                onClick={() =>
                                  setConfirmModal({
                                    isOpen: true,
                                    title: 'Excluir Conta Definitivamente',
                                    description: `Esta ação apagará permanentemente a conta de ${u.name} (${u.email}) e todos os seus registros em cascata.`,
                                    actionType: 'DELETE_USER',
                                    targetUser: u,
                                    danger: true,
                                  })
                                }
                                className="p-1.5 rounded-lg bg-[#FAF6F0] hover:bg-red-100 text-red-800 disabled:opacity-30 cursor-pointer"
                                title="Excluir conta definitivamente"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Paginação */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between pt-3 border-t border-[#E2D7CB]/60 text-xs">
                  <span className="text-[#8D7B70]">
                    Página {currentPage} de {totalPages} ({filteredUsers.length} alunos)
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      disabled={currentPage <= 1}
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      className="px-3 py-1 rounded-lg bg-[#FAF6F0] border border-[#E2D7CB] disabled:opacity-40 cursor-pointer font-bold"
                    >
                      Anterior
                    </button>
                    <button
                      disabled={currentPage >= totalPages}
                      onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                      className="px-3 py-1 rounded-lg bg-[#FAF6F0] border border-[#E2D7CB] disabled:opacity-40 cursor-pointer font-bold"
                    >
                      Próxima
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* =====================================================================
              CONTEÚDO DA ABA 2: MODERAÇÃO DO RANKING & DENÚNCIAS
              ===================================================================== */}
          {activeTab === 'ranking' && (
            <div className="space-y-6">
              {/* Participantes Ativos */}
              <div>
                <h3 className="text-sm font-bold text-[#1F140E] mb-2 flex items-center gap-1.5">
                  <Flame className="w-4 h-4 text-amber-600" />
                  Alunos Participando do Ranking Público
                </h3>
                <div className="divide-y divide-[#E2D7CB]/60 border border-[#E2D7CB] rounded-2xl overflow-hidden bg-[#FAF6F0]/30">
                  {users.filter((u) => u.showInRanking).length === 0 ? (
                    <div className="p-6 text-center text-xs text-[#8D7B70]">
                      Nenhum aluno está com o ranking público ativo no momento.
                    </div>
                  ) : (
                    users
                      .filter((u) => u.showInRanking)
                      .map((u) => (
                        <div
                          key={u.id}
                          className="p-3.5 flex items-center justify-between gap-3 text-xs"
                        >
                          <div>
                            <span className="font-bold text-[#1F140E] block">
                              {u.displayName} ({u.name})
                            </span>
                            <span className="text-[11px] text-[#8D7B70]">
                              {u.email} • {u.totalHours}h acumuladas • Base: {u.baseDays}d
                            </span>
                          </div>

                          <button
                            onClick={() =>
                              setConfirmModal({
                                isOpen: true,
                                title: 'Remover Aluno do Ranking',
                                description: `Deseja remover ${u.displayName} do ranking público? A opção será desativada no perfil dele.`,
                                actionType: 'REMOVE_FROM_RANKING',
                                targetUser: u,
                              })
                            }
                            className="btn-secondary-tactile px-3 py-1.5 rounded-xl text-xs font-bold text-rose-800 border-rose-300 hover:border-rose-500 cursor-pointer"
                          >
                            Remover do Ranking
                          </button>
                        </div>
                      ))
                  )}
                </div>
              </div>

              {/* Denúncias / Reports */}
              <div>
                <h3 className="text-sm font-bold text-[#1F140E] mb-2 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-rose-700" />
                  Denúncias de Conduta / Horas Suspeitas
                </h3>
                <div className="divide-y divide-[#E2D7CB]/60 border border-[#E2D7CB] rounded-2xl overflow-hidden bg-[#FAF6F0]/30">
                  {reports.length === 0 ? (
                    <div className="p-6 text-center text-xs text-[#8D7B70]">
                      Nenhuma denúncia ou reporte registrado. Todos os dados da comunidade estão em conformidade.
                    </div>
                  ) : (
                    reports.map((r) => (
                      <div key={r.id} className="p-3.5 flex items-center justify-between gap-3 text-xs">
                        <div>
                          <span className="font-bold text-[#1F140E] block">
                            Denunciado: {r.reportedName}
                          </span>
                          <p className="text-[11px] text-[#5C453B] mt-0.5 italic">
                            &quot;{r.reason}&quot;
                          </p>
                          <span className="text-[10px] text-[#8D7B70]">
                            Status: {r.status} • Registrado em {new Date(r.createdAt).toLocaleDateString()}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-50 text-amber-800">
                            {r.status}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* =====================================================================
              CONTEÚDO DA ABA 3: LOG DE AUDITORIA (ADMINLOG)
              ===================================================================== */}
          {activeTab === 'audit' && (
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-[#1F140E] flex items-center gap-1.5">
                <Lock className="w-4 h-4 text-[#C85A17]" />
                Histórico de Ações Administrativas Executadas
              </h3>

              <div className="border border-[#E2D7CB] rounded-2xl overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#FAF6F0]">
                    <tr className="border-b border-[#E2D7CB] text-[#8D7B70] text-[10px] font-bold uppercase">
                      <th className="py-2.5 px-3">Data/Hora</th>
                      <th className="py-2.5 px-3">Administrador</th>
                      <th className="py-2.5 px-3">Ação</th>
                      <th className="py-2.5 px-3">Alvo</th>
                      <th className="py-2.5 px-3">Detalhes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2D7CB]/60">
                    {logs.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-6 text-center text-[#8D7B70]">
                          Nenhuma ação registrada no log ainda.
                        </td>
                      </tr>
                    ) : (
                      logs.map((log) => (
                        <tr key={log.id} className="hover:bg-[#FAF6F0]/40 font-mono text-[11px]">
                          <td className="py-2.5 px-3 text-[#8D7B70]">
                            {new Date(log.createdAt).toLocaleString('pt-BR')}
                          </td>
                          <td className="py-2.5 px-3 font-bold text-[#1F140E]">
                            {log.adminEmail}
                          </td>
                          <td className="py-2.5 px-3">
                            <span className="px-2 py-0.5 rounded-md bg-[#FAF6F0] border border-[#E2D7CB] font-bold text-[#C85A17]">
                              {log.action}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-[#5C453B]">
                            {log.targetEmail || '-'}
                          </td>
                          <td className="py-2.5 px-3 text-[#8D7B70] max-w-xs truncate">
                            {log.details || '-'}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* =========================================================================
          MODAIS TÁTEIS: CONFIRMAÇÃO, SENHA E DETALHES
          ========================================================================= */}

      {/* Modal de Confirmação de Ação */}
      {confirmModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-[#FFFFFF] w-full max-w-md rounded-3xl p-6 border border-[#E2D7CB] shadow-2xl space-y-4">
            <div className="flex items-center gap-3">
              <div
                className={`w-10 h-10 rounded-2xl flex items-center justify-center ${
                  confirmModal.danger ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-800'
                }`}
              >
                <AlertTriangle size={20} />
              </div>
              <div>
                <h3 className="text-base font-bold text-[#1F140E]">
                  {confirmModal.title}
                </h3>
                <span className="text-[11px] text-[#8D7B70]">
                  Confirmação de ação administrativa
                </span>
              </div>
            </div>

            <p className="text-xs text-[#5C453B] leading-relaxed">
              {confirmModal.description}
            </p>

            <div className="flex justify-end gap-2 pt-2 border-t border-[#E2D7CB]/60">
              <button
                type="button"
                disabled={actionLoading}
                onClick={() => setConfirmModal({ isOpen: false, title: '', description: '', actionType: '' })}
                className="btn-secondary-tactile px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={actionLoading}
                onClick={handleExecuteAction}
                className={`btn-tactile px-4 py-2 rounded-xl text-xs font-bold cursor-pointer flex items-center gap-1.5 ${
                  confirmModal.danger ? '!bg-rose-700 !text-white hover:!bg-rose-800' : ''
                }`}
              >
                {actionLoading ? 'Processando...' : 'Confirmar e Executar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Senha Temporária Gerada */}
      {tempPasswordModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-[#FFFFFF] w-full max-w-md rounded-3xl p-6 border border-[#E2D7CB] shadow-2xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-800 flex items-center justify-center">
                <KeyRound size={20} />
              </div>
              <div>
                <h3 className="text-base font-bold text-[#1F140E]">
                  Nova Senha Temporária
                </h3>
                <span className="text-[11px] text-[#8D7B70]">
                  Gerada com segurança via bcrypt
                </span>
              </div>
            </div>

            <p className="text-xs text-[#5C453B] leading-relaxed">
              A senha do aluno <strong>{tempPasswordModal.userEmail}</strong> foi redefinida com sucesso. Repasse esta senha provisória ao usuário para que ele consiga fazer login:
            </p>

            <div className="flex items-center gap-2 p-3 bg-[#FAF6F0] rounded-2xl border border-[#E2D7CB]">
              <span className="font-mono text-base font-black text-[#C85A17] tracking-wider select-all flex-1">
                {tempPasswordModal.tempPass}
              </span>
              <button
                onClick={() => {
                  navigator.clipboard.writeText(tempPasswordModal.tempPass);
                  setCopiedPass(true);
                  setTimeout(() => setCopiedPass(false), 2000);
                }}
                className="btn-tactile px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                {copiedPass ? <Check size={13} /> : <Copy size={13} />}
                <span>{copiedPass ? 'Copiada!' : 'Copiar'}</span>
              </button>
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setTempPasswordModal({ isOpen: false, userEmail: '', tempPass: '' })}
                className="btn-secondary-tactile px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Detalhes do Usuário */}
      {detailsModalUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-[#FFFFFF] w-full max-w-lg rounded-3xl p-6 border border-[#E2D7CB] shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-[#E2D7CB]/60 pb-3">
              <div>
                <h3 className="text-base font-bold text-[#1F140E]">
                  Detalhes do Aluno
                </h3>
                <span className="text-[11px] font-mono text-[#8D7B70]">
                  ID: {detailsModalUser.id}
                </span>
              </div>
              <button
                onClick={() => setDetailsModalUser(null)}
                className="p-1 rounded-lg text-[#8D7B70] hover:text-[#1F140E] cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 bg-[#FAF6F0] rounded-2xl border border-[#E2D7CB]">
                <span className="text-[10px] text-[#8D7B70] block font-bold uppercase">Nome Completo</span>
                <span className="font-bold text-[#1F140E] mt-0.5 block">{detailsModalUser.name}</span>
              </div>

              <div className="p-3 bg-[#FAF6F0] rounded-2xl border border-[#E2D7CB]">
                <span className="text-[10px] text-[#8D7B70] block font-bold uppercase">Apelido (Ranking)</span>
                <span className="font-bold text-[#1F140E] mt-0.5 block">{detailsModalUser.displayName}</span>
              </div>

              <div className="p-3 bg-[#FAF6F0] rounded-2xl border border-[#E2D7CB] col-span-2">
                <span className="text-[10px] text-[#8D7B70] block font-bold uppercase">E-mail Cadastrado</span>
                <span className="font-mono text-[#5C453B] mt-0.5 block">{detailsModalUser.email}</span>
              </div>

              <div className="p-3 bg-[#FAF6F0] rounded-2xl border border-[#E2D7CB]">
                <span className="text-[10px] text-[#8D7B70] block font-bold uppercase">Papel de Acesso</span>
                <span className="font-bold text-[#C85A17] mt-0.5 block">{detailsModalUser.role}</span>
              </div>

              <div className="p-3 bg-[#FAF6F0] rounded-2xl border border-[#E2D7CB]">
                <span className="text-[10px] text-[#8D7B70] block font-bold uppercase">Status da Conta</span>
                <span className="font-bold text-emerald-800 mt-0.5 block">{detailsModalUser.status}</span>
              </div>

              <div className="p-3 bg-[#FAF6F0] rounded-2xl border border-[#E2D7CB]">
                <span className="text-[10px] text-[#8D7B70] block font-bold uppercase">Horas Registradas</span>
                <span className="font-mono font-bold text-[#1F140E] mt-0.5 block">{detailsModalUser.totalHours} horas</span>
              </div>

              <div className="p-3 bg-[#FAF6F0] rounded-2xl border border-[#E2D7CB]">
                <span className="text-[10px] text-[#8D7B70] block font-bold uppercase">Dias Base Anteriores</span>
                <span className="font-mono font-bold text-[#1F140E] mt-0.5 block">{detailsModalUser.baseDays} dias</span>
              </div>

              <div className="p-3 bg-[#FAF6F0] rounded-2xl border border-[#E2D7CB]">
                <span className="text-[10px] text-[#8D7B70] block font-bold uppercase">Data de Cadastro</span>
                <span className="font-mono text-[#8D7B70] mt-0.5 block">
                  {new Date(detailsModalUser.createdAt).toLocaleDateString('pt-BR')}
                </span>
              </div>

              <div className="p-3 bg-[#FAF6F0] rounded-2xl border border-[#E2D7CB]">
                <span className="text-[10px] text-[#8D7B70] block font-bold uppercase">Último Estudo</span>
                <span className="font-mono text-[#8D7B70] mt-0.5 block">
                  {detailsModalUser.lastRecordDate || 'Sem registros'}
                </span>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setDetailsModalUser(null)}
                className="btn-secondary-tactile px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
