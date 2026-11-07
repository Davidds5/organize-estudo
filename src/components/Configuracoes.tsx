'use client';

import React, { useRef, useState, useEffect } from 'react';
import { AppState, StudySettings, AuthUser } from '@/types';
import {
  Download,
  Upload,
  AlertTriangle,
  RotateCcw,
  ShieldCheck,
  Calendar,
  Save,
  CheckCircle2,
  HardDrive,
  Trash2,
  User,
  Globe,
  Lock,
  Trophy,
  BookOpen,
  Cloud,
  Database,
} from 'lucide-react';

interface ConfiguracoesProps {
  appState: AppState;
  user?: AuthUser | null;
  onUpdateSettings: (settings: StudySettings) => void;
  onImportState: (state: AppState) => void;
  onResetData: () => void;
  isBackupWarning: boolean;
  onExportBackup: () => void;
  onUpdateUser?: (updated: Partial<AuthUser>) => Promise<void>;
  onResetCurriculum?: () => Promise<void>;
}

export function Configuracoes({
  appState,
  user,
  onUpdateSettings,
  onImportState,
  onResetData,
  isBackupWarning,
  onExportBackup,
  onUpdateUser,
  onResetCurriculum,
}: ConfiguracoesProps) {
  // Parâmetros de Jornada
  const [seedDays, setSeedDays] = useState(user?.baseDays ?? appState.settings.baseDays ?? appState.settings.seedCompletedDays ?? 0);
  const [targetDays, setTargetDays] = useState(appState.settings.totalTargetDays);
  const [workHours, setWorkHours] = useState(appState.settings.dailyWorkTargetHours);
  const [offHours, setOffHours] = useState(appState.settings.dailyOffTargetHours);
  const [saveAlert, setSaveAlert] = useState(false);

  // Perfil
  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [timezone, setTimezone] = useState(user?.timezone || 'America/Sao_Paulo');
  const [showInRanking, setShowInRanking] = useState(user?.showInRanking ?? false);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileAlert, setProfileAlert] = useState(false);

  // Modal Restaurar Trilha Padrão
  const [isResetCurriculumModalOpen, setIsResetCurriculumModalOpen] = useState(false);
  const [resetCurriculumLoading, setResetCurriculumLoading] = useState(false);
  const [restorePreview, setRestorePreview] = useState<{
    missingMonthsCount: number;
    missingTasksCount: number;
    existingTasksCount: number;
    userEditedCount: number;
  } | null>(null);

  useEffect(() => {
    if (isResetCurriculumModalOpen) {
      fetch('/api/study/reset-curriculum')
        .then((r) => r.json())
        .then((d) => {
          if (d.ok && d.summary) {
            setRestorePreview(d.summary);
          }
        })
        .catch(() => {});
    } else {
      setRestorePreview(null);
    }
  }, [isResetCurriculumModalOpen]);

  // Exclusão de Conta
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteConfirmationText, setDeleteConfirmationText] = useState('');
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Snapshots de Backup na Nuvem (Últimos 7)
  const [cloudBackups, setCloudBackups] = useState<
    { id: string; reason: string; createdAt: string; summary: { recordsCount: number; tasksCount: number; monthsCount: number } }[]
  >([]);
  const [loadingBackups, setLoadingBackups] = useState(false);
  const [creatingBackup, setCreatingBackup] = useState(false);
  const [restoringBackupId, setRestoringBackupId] = useState<string | null>(null);
  const [backupSuccessMsg, setBackupSuccessMsg] = useState<string | null>(null);

  const fetchCloudBackups = async () => {
    setLoadingBackups(true);
    try {
      const res = await fetch('/api/study/backups');
      if (res.ok) {
        const data = await res.json();
        setCloudBackups(data.backups || []);
      }
    } catch {
      // Ignora erro de rede
    } finally {
      setLoadingBackups(false);
    }
  };

  useEffect(() => {
    fetchCloudBackups();
  }, []);

  const handleCreateCloudBackup = async () => {
    setCreatingBackup(true);
    try {
      const res = await fetch('/api/study/backups', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: 'MANUAL' }),
      });
      if (res.ok) {
        setBackupSuccessMsg('Snapshot de backup gerado com sucesso no servidor!');
        setTimeout(() => setBackupSuccessMsg(null), 3500);
        await fetchCloudBackups();
      }
    } catch {
      alert('Erro ao criar backup na nuvem.');
    } finally {
      setCreatingBackup(false);
    }
  };

  const handleRestoreCloudBackup = async (backupId: string) => {
    if (!confirm('Deseja restaurar este ponto de backup? A restauração funciona em modo aditivo e não apaga seus dados atuais.')) {
      return;
    }
    setRestoringBackupId(backupId);
    try {
      const res = await fetch('/api/study/backups/restore', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ backupId }),
      });
      const data = await res.json();
      if (res.ok) {
        alert(`Backup restaurado com sucesso! ${data.summary.tasksRestored} aulas e ${data.summary.recordsRestored} registros sincronizados.`);
        window.location.reload();
      } else {
        alert(data.error || 'Erro ao restaurar backup');
      }
    } catch {
      alert('Erro ao restaurar backup na nuvem.');
    } finally {
      setRestoringBackupId(null);
    }
  };

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    const numericSeedDays = Number(seedDays);
    onUpdateSettings({
      ...appState.settings,
      baseDays: numericSeedDays,
      seedCompletedDays: numericSeedDays,
      totalTargetDays: Number(targetDays),
      dailyWorkTargetHours: Number(workHours),
      dailyOffTargetHours: Number(offHours),
    });
    if (onUpdateUser) {
      onUpdateUser({ baseDays: numericSeedDays });
    }
    setSaveAlert(true);
    setTimeout(() => setSaveAlert(false), 2000);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onUpdateUser) return;
    setProfileSaving(true);
    try {
      await onUpdateUser({ displayName, timezone, showInRanking });
      setProfileAlert(true);
      setTimeout(() => setProfileAlert(false), 2500);
    } catch {
      alert('Erro ao atualizar perfil.');
    } finally {
      setProfileSaving(false);
    }
  };

  const handleDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (deleteConfirmationText !== 'EXCLUIR') {
      setDeleteError('Digite EXCLUIR em maiúsculas para confirmar.');
      return;
    }

    setDeleteLoading(true);
    setDeleteError(null);

    try {
      const res = await fetch('/api/user/delete-account', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: deletePassword }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Erro ao excluir conta.');
      }

      // Redireciona para o login
      window.location.href = '/login';
    } catch (err: unknown) {
      if (err instanceof Error) {
        setDeleteError(err.message);
      } else {
        setDeleteError('Erro ao excluir conta.');
      }
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const content = event.target?.result as string;
        const parsed = JSON.parse(content);
        if (parsed && (parsed.settings || parsed.records) && (Array.isArray(parsed.tasks) || Array.isArray(parsed.records))) {
          onImportState(parsed);
          alert('✅ Backup importado com sucesso!');
        } else {
          alert('❌ Arquivo de backup inválido.');
        }
      } catch {
        alert('❌ Erro ao ler o arquivo JSON.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6">
      {/* Alerta de Backup */}
      {isBackupWarning ? (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-center justify-between gap-3 text-amber-900 shadow-sm">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0" />
            <p className="text-xs sm:text-sm font-medium">
              Faz mais de 7 dias desde o seu último backup local. Baixe uma cópia JSON para manter seus dados seguros.
            </p>
          </div>
          <button
            onClick={onExportBackup}
            className="btn-tactile px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Backup Agora
          </button>
        </div>
      ) : (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex items-center gap-2.5 text-emerald-900 shadow-xs">
          <ShieldCheck className="w-5 h-5 text-emerald-600 flex-shrink-0" />
          <p className="text-xs sm:text-sm font-medium">
            Seus dados estão sincronizados com sua conta online e seguros na nuvem!
          </p>
        </div>
      )}

      {/* =========================================================================
          PERFIL DO USUÁRIO & FUSO HORÁRIO
          ========================================================================= */}
      {user && (
        <div className="bg-card rounded-2xl p-5 border border-surface-border shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <User className="w-5 h-5 text-terracotta" />
              <h2 className="text-base sm:text-lg font-bold text-coffee">
                Minha Conta & Fuso Horário
              </h2>
            </div>
            {profileAlert && (
              <span className="text-xs text-emerald-700 font-bold flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Perfil salvo!
              </span>
            )}
          </div>

          <form onSubmit={handleSaveProfile} className="space-y-4 text-xs sm:text-sm">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="block font-bold text-coffee">Apelido Público:</label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full px-3 py-2 bg-canvas rounded-xl border border-surface-border text-coffee"
                  placeholder="Seu nome ou apelido"
                />
                <span className="text-[11px] text-coffee-muted">
                  Visível no ranking da comunidade.
                </span>
              </div>

              <div className="space-y-1">
                <label className="block font-bold text-coffee">E-mail Cadastrado:</label>
                <input
                  type="text"
                  disabled
                  value={user.email}
                  className="w-full px-3 py-2 bg-canvas/50 rounded-xl border border-surface-border text-coffee-muted opacity-80 cursor-not-allowed"
                />
              </div>

              <div className="space-y-1 sm:col-span-2">
                <label className="block font-bold text-coffee flex items-center gap-1.5">
                  <Globe size={14} className="text-terracotta" />
                  Fuso Horário (calcula &quot;hoje&quot; e &quot;semana&quot;):
                </label>
                <select
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value)}
                  className="w-full px-3 py-2 bg-canvas rounded-xl border border-surface-border text-coffee"
                >
                  <option value="America/Sao_Paulo">América / São Paulo (Brasília GMT-3)</option>
                  <option value="America/Manaus">América / Manaus (GMT-4)</option>
                  <option value="America/Belem">América / Belém (GMT-3)</option>
                  <option value="America/Fortaleza">América / Fortaleza (GMT-3)</option>
                  <option value="America/Recife">América / Recife (GMT-3)</option>
                  <option value="America/Cuiaba">América / Cuiabá (GMT-4)</option>
                  <option value="America/Porto_Velho">América / Porto Velho (GMT-4)</option>
                  <option value="America/Rio_Branco">América / Rio Branco (GMT-5)</option>
                  <option value="Atlantic/Noronha">Fernando de Noronha (GMT-2)</option>
                  <option value="Europe/Lisbon">Europa / Lisboa (GMT+0 / GMT+1)</option>
                </select>
              </div>

              {/* Toggle de Participação no Ranking Público */}
              <div className="space-y-2 sm:col-span-2 pt-3 border-t border-surface-border/60">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <label className="font-bold text-coffee flex items-center gap-1.5 cursor-pointer text-xs sm:text-sm">
                      <Trophy size={14} className="text-amber-600" />
                      Participar do Ranking Público da Comunidade
                    </label>
                    <p className="text-[11px] text-coffee-muted leading-relaxed">
                      Ao ativar, seu <strong>apelido público ({displayName || user.displayName || 'você'})</strong>, horas acumuladas na semana e sequência de dias aparecem na aba <em>Progresso</em> para outros colegas da turma Clovin DEV. Suas anotações, diário e matérias específicas continuam 100% privadas. Você pode desativar e sair do ranking a qualquer momento.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={showInRanking}
                    onChange={(e) => setShowInRanking(e.target.checked)}
                    className="w-5 h-5 mt-1 rounded text-terracotta cursor-pointer accent-[#A25E35] shrink-0"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="submit"
                disabled={profileSaving}
                className="btn-tactile px-5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                {profileSaving ? 'Salvando...' : 'Atualizar Perfil'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* =========================================================================
          EXPORTAÇÃO & IMPORTAÇÃO DE DADOS (JSON)
          ========================================================================= */}
      <div className="bg-card rounded-2xl p-5 border border-surface-border shadow-sm space-y-4">
        <div className="flex items-center gap-2">
          <HardDrive className="w-5 h-5 text-terracotta" />
          <h2 className="text-base sm:text-lg font-bold text-coffee">
            Backup & Exportação Completa de Dados
          </h2>
        </div>

        <p className="text-xs text-coffee-muted">
          Você tem total controle e soberania sobre seus dados (em conformidade com a LGPD). Baixe uma cópia integral do seu histórico ou restaure um backup anterior:
        </p>

        {isBackupWarning && (
          <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl text-amber-900 text-xs flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold block">Lembrete semanal de segurança:</span>
              <span className="text-amber-800 text-[11px]">
                Faz mais de 7 dias desde o seu último backup (ou ele ainda não foi realizado). Baixe uma cópia JSON agora para manter seus estudos sempre protegidos.
              </span>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <a
            href="/api/user/export-data"
            onClick={() => onExportBackup()}
            className="btn-tactile px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 cursor-pointer inline-flex shadow-xs"
            download
          >
            <Download className="w-4 h-4" />
            Backup Agora (Exportar JSON)
          </a>

          <button
            onClick={() => fileInputRef.current?.click()}
            className="btn-secondary-tactile px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            Importar Arquivo JSON
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>
      </div>

      {/* =========================================================================
          PONTOS DE RESTAURAÇÃO / BACKUP AUTOMÁTICO NA NUVEM (ÚLTIMOS 7)
          ========================================================================= */}
      <div className="bg-card rounded-2xl p-5 border border-surface-border shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Cloud className="w-5 h-5 text-terracotta" />
            <h2 className="text-base sm:text-lg font-bold text-coffee">
              Snapshots de Backup na Nuvem (Servidor Postgres)
            </h2>
          </div>
          <button
            type="button"
            onClick={handleCreateCloudBackup}
            disabled={creatingBackup}
            className="btn-tactile px-3.5 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Database className="w-3.5 h-3.5" />
            {creatingBackup ? 'Criando Snapshot...' : 'Criar Ponto de Backup Agora'}
          </button>
        </div>

        <p className="text-xs text-coffee-muted">
          O sistema mantém automaticamente até 7 snapshots históricos do seu progresso na nuvem. Você pode restaurar qualquer ponto anterior sem perder dados adicionados recentemente (modo aditivo):
        </p>

        {backupSuccessMsg && (
          <div className="p-3 bg-emerald-500/10 border border-emerald-500/25 rounded-xl text-emerald-800 text-xs font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{backupSuccessMsg}</span>
          </div>
        )}

        {loadingBackups ? (
          <div className="py-6 flex items-center justify-center gap-2 text-xs text-coffee-muted">
            <div className="w-4 h-4 border-2 border-terracotta border-t-transparent rounded-full animate-spin" />
            <span>Carregando snapshots da nuvem...</span>
          </div>
        ) : cloudBackups.length === 0 ? (
          <div className="py-4 px-3 bg-canvas rounded-xl border border-surface-border text-center text-xs text-coffee-muted">
            Nenhum snapshot de backup criado ainda. Clique no botão acima para criar seu primeiro ponto de restauração.
          </div>
        ) : (
          <div className="space-y-2">
            {cloudBackups.map((b) => (
              <div
                key={b.id}
                className="flex items-center justify-between p-3 bg-canvas rounded-xl border border-surface-border hover:border-terracotta/30 transition-all text-xs"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-coffee">
                      {new Date(b.createdAt).toLocaleDateString('pt-BR', {
                        day: '2-digit',
                        month: '2-digit',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                    <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-terracotta/10 text-terracotta border border-terracotta/20">
                      {b.reason}
                    </span>
                  </div>
                  <p className="text-[11px] text-coffee-muted mt-0.5">
                    {b.summary.tasksCount} aulas · {b.summary.recordsCount} registros · {b.summary.monthsCount} módulos
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handleRestoreCloudBackup(b.id)}
                  disabled={restoringBackupId === b.id}
                  className="btn-secondary-tactile px-3 py-1.5 rounded-lg text-xs font-bold text-coffee hover:text-terracotta flex items-center gap-1 cursor-pointer disabled:opacity-50"
                >
                  <RotateCcw className="w-3 h-3 text-terracotta" />
                  {restoringBackupId === b.id ? 'Restaurando...' : 'Restaurar'}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* =========================================================================
          AJUSTE DE PARÂMETROS DA JORNADA
          ========================================================================= */}
      <div className="bg-card rounded-2xl p-5 border border-surface-border shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Calendar className="w-5 h-5 text-terracotta" />
            <h2 className="text-base sm:text-lg font-bold text-coffee">
              Parâmetros da Jornada dos 180 Dias
            </h2>
          </div>
          {saveAlert && (
            <span className="text-xs text-emerald-700 font-bold flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" /> Atualizado!
            </span>
          )}
        </div>

        <form onSubmit={handleSaveSettings} className="space-y-4 text-xs sm:text-sm">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="block font-bold text-coffee">
                Dias já estudados antes do app:
              </label>
              <input
                type="number"
                min={0}
                max={365}
                value={seedDays}
                onChange={(e) => setSeedDays(Number(e.target.value))}
                className="w-full px-3 py-2 bg-canvas rounded-xl border border-surface-border font-mono font-bold text-coffee"
              />
              <span className="text-[11px] text-coffee-muted">
                Dias de estudo cumpridos antes de usar a plataforma. Soma ao placar geral (ex: 26 base + dias registrados no app).
              </span>
            </div>

            <div className="space-y-1">
              <label className="block font-bold text-coffee">
                Meta Total de Dias da Jornada:
              </label>
              <input
                type="number"
                min={30}
                max={365}
                value={targetDays}
                onChange={(e) => setTargetDays(Number(e.target.value))}
                className="w-full px-3 py-2 bg-canvas rounded-xl border border-surface-border font-mono font-bold text-coffee"
              />
              <span className="text-[11px] text-coffee-muted">
                Meta do plano mestre: 180 dias de estudo efetivo.
              </span>
            </div>

            <div className="space-y-1">
              <label className="block font-bold text-coffee">
                Meta em Dia de Trabalho (horas/dia):
              </label>
              <input
                type="number"
                step="0.5"
                min={1}
                max={8}
                value={workHours}
                onChange={(e) => setWorkHours(Number(e.target.value))}
                className="w-full px-3 py-2 bg-canvas rounded-xl border border-surface-border font-mono font-bold text-coffee"
              />
            </div>

            <div className="space-y-1">
              <label className="block font-bold text-coffee">
                Meta em Dia de Folga (horas/dia):
              </label>
              <input
                type="number"
                step="0.5"
                min={2}
                max={12}
                value={offHours}
                onChange={(e) => setOffHours(Number(e.target.value))}
                className="w-full px-3 py-2 bg-canvas rounded-xl border border-surface-border font-mono font-bold text-coffee"
              />
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              className="btn-tactile px-5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              Salvar Parâmetros
            </button>
          </div>
        </form>
      </div>

      {/* =========================================================================
          ZONA DE PERIGO / EXCLUSÃO
          ========================================================================= */}
      <div className="bg-red-50/50 rounded-2xl p-5 border border-red-200/80 shadow-xs space-y-4">
        <h3 className="text-xs font-bold text-red-900 uppercase tracking-wider flex items-center gap-1.5">
          <AlertTriangle size={15} />
          Zona de Perigo & Privacidade
        </h3>

        <div className="space-y-3">
          <div>
            <p className="text-xs text-red-800 font-semibold mb-1">
              Restaurar trilha padrão inicial:
            </p>
            <p className="text-xs text-red-700/80 mb-2">
              Restaura a trilha dos 6 meses e aulas recomendadas da comunidade.
            </p>
            <button
              type="button"
              onClick={() => setIsResetCurriculumModalOpen(true)}
              className="btn-secondary-tactile px-4 py-2.5 rounded-xl text-xs font-bold text-red-800 border-red-300 hover:border-red-500 flex items-center gap-1.5 bg-white cursor-pointer min-h-[44px]"
            >
              <RotateCcw className="w-3.5 h-3.5 text-terracotta" />
              Restaurar Trilha Padrão
            </button>
          </div>

          <div className="pt-3 border-t border-red-200/60">
            <p className="text-xs text-red-900 font-bold mb-1">
              Excluir minha conta e todos os meus dados (LGPD):
            </p>
            <p className="text-xs text-red-700/80 mb-3">
              Apaga permanentemente seu usuário, histórico de estudos, anotações e progresso da trilha. Esta ação não pode ser desfeita.
            </p>
            <button
              onClick={() => setIsDeleteModalOpen(true)}
              className="btn-tactile px-4 py-2 rounded-xl text-xs font-bold !bg-red-700 !text-white hover:!bg-red-800 flex items-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Excluir Minha Conta Definitivamente
            </button>
          </div>
        </div>
      </div>

      {/* Modal de Confirmação Tátil de Exclusão */}
      {isDeleteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-card max-w-md w-full rounded-2xl border border-red-200 p-6 shadow-tactile space-y-4">
            <div className="w-10 h-10 rounded-full bg-red-100 text-red-700 flex items-center justify-center">
              <Trash2 size={20} />
            </div>

            <div>
              <h3 className="text-lg font-bold text-coffee">
                Excluir conta permanentemente?
              </h3>
              <p className="text-xs text-coffee-muted mt-1 leading-relaxed">
                Todos os seus registros de estudo, anotações do diário e progresso serão apagados em definitivo de nossos servidores.
              </p>
            </div>

            {deleteError && (
              <div className="p-3 bg-red-500/10 border border-red-500/25 rounded-xl text-red-800 text-xs font-medium">
                {deleteError}
              </div>
            )}

            <form onSubmit={handleDeleteAccount} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-coffee mb-1">
                  Confirme digitando EXCLUIR em maiúsculas:
                </label>
                <input
                  type="text"
                  required
                  value={deleteConfirmationText}
                  onChange={(e) => setDeleteConfirmationText(e.target.value)}
                  placeholder="EXCLUIR"
                  className="w-full px-3 py-2 bg-canvas rounded-xl border border-red-300 font-mono text-sm text-coffee"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-coffee mb-1">
                  Sua senha para autorizar:
                </label>
                <div className="relative">
                  <Lock size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone/40 pointer-events-none" />
                  <input
                    type="password"
                    required
                    value={deletePassword}
                    onChange={(e) => setDeletePassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-9 pr-3 py-2 bg-canvas rounded-xl border border-surface-border text-sm text-coffee"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3">
                <button
                  type="button"
                  disabled={deleteLoading}
                  onClick={() => {
                    setIsDeleteModalOpen(false);
                    setDeleteError(null);
                  }}
                  className="btn-secondary-tactile px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={deleteLoading || deleteConfirmationText !== 'EXCLUIR'}
                  className="btn-tactile px-4 py-2 rounded-xl text-xs font-bold !bg-red-700 !text-white hover:!bg-red-800 cursor-pointer disabled:opacity-40"
                >
                  {deleteLoading ? 'Excluindo...' : 'Confirmar e Apagar Tudo'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal de Confirmação: Restaurar Trilha Padrão */}
      {isResetCurriculumModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-card max-w-md w-full rounded-2xl border border-surface-border p-6 shadow-tactile space-y-4">
            <div className="w-10 h-10 rounded-full bg-terracotta/10 text-terracotta flex items-center justify-center border border-terracotta/20">
              <RotateCcw size={20} />
            </div>

            <div>
              <h3 className="text-lg font-bold text-coffee">
                Restaurar Trilha Padrão (Modo 100% Aditivo)?
              </h3>
              <p className="text-xs text-coffee-muted mt-1 leading-relaxed">
                Esta ação é <strong>estritamente aditiva</strong>: ela apenas preenche módulos e aulas padrão que estejam ausentes na sua conta.
              </p>

              <div className="mt-3 p-3 bg-canvas border border-surface-border rounded-xl text-xs space-y-1.5 text-left">
                <span className="font-bold text-coffee block">Resumo do Impacto Seguro:</span>
                <p className="text-coffee-muted text-[11px]">
                  • Módulos que serão adicionados: <strong className="text-coffee">{restorePreview ? restorePreview.missingMonthsCount : 'Calculando...'}</strong>
                </p>
                <p className="text-coffee-muted text-[11px]">
                  • Aulas que serão adicionadas: <strong className="text-coffee">{restorePreview ? restorePreview.missingTasksCount : 'Calculando...'}</strong>
                </p>
                <p className="text-emerald-800 font-semibold text-[11px] pt-1 border-t border-surface-border/60">
                  ✓ Suas aulas criadas/editadas, histórico de estudos, notas e horas gastas NÃO serão alterados.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-surface-border">
              <button
                type="button"
                disabled={resetCurriculumLoading}
                onClick={() => setIsResetCurriculumModalOpen(false)}
                className="btn-secondary-tactile px-4 py-2.5 rounded-xl text-xs font-bold cursor-pointer min-h-[44px]"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={resetCurriculumLoading}
                onClick={async () => {
                  setResetCurriculumLoading(true);
                  try {
                    if (onResetCurriculum) {
                      await onResetCurriculum();
                    } else {
                      onResetData();
                    }
                    setIsResetCurriculumModalOpen(false);
                  } finally {
                    setResetCurriculumLoading(false);
                  }
                }}
                className="btn-tactile px-5 py-2.5 rounded-xl text-xs font-bold cursor-pointer min-h-[44px]"
              >
                {resetCurriculumLoading ? 'Restaurando...' : 'Confirmar e Restaurar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          DOCUMENTOS LEGAIS & TRANSPARÊNCIA (LGPD)
          ========================================================================= */}
      <div className="bg-card rounded-2xl p-5 border border-surface-border shadow-xs space-y-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-terracotta" />
          <h2 className="text-base sm:text-lg font-bold text-coffee">
            Termos de Uso & Política de Privacidade (LGPD)
          </h2>
        </div>

        <p className="text-xs text-coffee-muted leading-relaxed">
          O OrganizeEstudo trata seus dados com respeito e transparência, em conformidade com a Lei Geral de Proteção de Dados (Lei nº 13.709/2018). Consulte nossos documentos completos ou acesse os canais de solicitação:
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <a
            href="/termos"
            target="_blank"
            className="btn-secondary-tactile px-3.5 py-2 rounded-xl text-xs font-bold text-coffee flex items-center gap-1.5 cursor-pointer min-h-[44px]"
          >
            <BookOpen className="w-3.5 h-3.5 text-coffee-muted" />
            Termos de Uso
          </a>

          <a
            href="/privacidade"
            target="_blank"
            className="btn-secondary-tactile px-3.5 py-2 rounded-xl text-xs font-bold text-coffee flex items-center gap-1.5 cursor-pointer min-h-[44px]"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-terracotta" />
            Política de Privacidade
          </a>
        </div>

        <div className="pt-2 border-t border-surface-border/60 text-[11px] text-coffee-faint">
          <span>Versão dos documentos: 06 de novembro de 2026 • Controlador: David Silva</span>
        </div>
      </div>
    </div>
  );
}
