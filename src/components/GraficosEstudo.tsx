'use client';

import React, { useState } from 'react';
import { StudyDayRecord, LeaderboardUser } from '@/types';
import {
  Trophy,
  Flame,
  Plus,
} from 'lucide-react';
import { GraficoDistribuicaoHoras } from './GraficoDistribuicaoHoras';

interface GraficosEstudoProps {
  history: StudyDayRecord[];
  leaderboard: LeaderboardUser[];
  workTargetHours?: number;
  offTargetHours?: number;
  onAddLeaderboardUser?: (user: LeaderboardUser) => void;
  onStartPomodoro?: () => void;
}

export function GraficosEstudo({
  history,
  leaderboard,
  workTargetHours = 2.0,
  offTargetHours = 4.0,
  onAddLeaderboardUser,
  onStartPomodoro,
}: GraficosEstudoProps) {
  const [isAddUserOpen, setIsAddUserOpen] = useState(false);
  const [newUserName, setNewUserName] = useState('');
  const [newUserHours, setNewUserHours] = useState(5.0);
  const [newUserGoal, setNewUserGoal] = useState('');

  // Ordenação do Leaderboard por horas desta semana
  const sortedLeaderboard = [...leaderboard].sort(
    (a, b) => b.hoursThisWeek - a.hoursThisWeek || b.hoursTotal - a.hoursTotal
  );

  const handleAddUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserName.trim() || !onAddLeaderboardUser) return;

    onAddLeaderboardUser({
      id: `user-${Date.now()}`,
      name: newUserName.trim(),
      hoursThisWeek: Number(newUserHours),
      hoursTotal: Number(newUserHours) * 4,
      streakDays: 1,
      currentGoal: newUserGoal.trim() || 'Estudo Focado',
    });

    setNewUserName('');
    setNewUserGoal('');
    setIsAddUserOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* =========================================================================
          SEÇÃO 1: GRÁFICO REDESENHADO DE DISTRIBUIÇÃO DE HORAS (CLOVIN TÁTIL)
          ========================================================================= */}
      <GraficoDistribuicaoHoras
        history={history}
        workTargetHours={workTargetHours}
        offTargetHours={offTargetHours}
        onStartPomodoro={onStartPomodoro}
      />

      {/* =========================================================================
          SEÇÃO 2: RANKING / LEADERBOARD DOS ALUNOS (COMUNIDADE CLOVIN DEV)
          ========================================================================= */}
      <div className="bg-card rounded-3xl p-5 sm:p-7 border border-surface-border shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center">
              <Trophy className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-coffee flex items-center gap-2">
                Ranking de Estudos • Comunidade Clovin DEV
              </h3>
              <p className="text-xs text-coffee-muted">
                Quem estudou mais horas e manteve maior constância na semana fica no topo!
              </p>
            </div>
          </div>

          <button
            onClick={() => setIsAddUserOpen(true)}
            className="btn-secondary-tactile px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 self-start sm:self-center cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Adicionar Aluno/Colega
          </button>
        </div>

        {/* Pódio dos 3 Primeiros Colocados */}
        <div className="grid grid-cols-3 gap-2 sm:gap-4 pt-2 pb-1">
          {/* 2º Lugar */}
          {sortedLeaderboard[1] && (
            <div className="bg-canvas p-3 sm:p-4 rounded-2xl border border-surface-border text-center flex flex-col justify-between order-1 sm:order-1 mt-4">
              <div>
                <span className="text-2xl sm:text-3xl">🥈</span>
                <span className="text-[10px] font-bold text-coffee-muted block uppercase tracking-wider mt-1">
                  2º Lugar
                </span>
                <h4 className="text-xs sm:text-sm font-bold text-coffee truncate mt-0.5">
                  {sortedLeaderboard[1].name}
                </h4>
              </div>
              <div className="mt-2 pt-2 border-t border-surface-border/60">
                <span className="text-base sm:text-lg font-extrabold font-mono text-coffee tabular-nums">
                  {sortedLeaderboard[1].hoursThisWeek}h
                </span>
                <span className="text-[10px] text-coffee-faint block">nesta semana</span>
              </div>
            </div>
          )}

          {/* 1º Lugar (Destaque Terracota) */}
          {sortedLeaderboard[0] && (
            <div className="bg-terracotta/10 border-2 border-terracotta p-3.5 sm:p-5 rounded-2xl sm:rounded-3xl text-center flex flex-col justify-between order-2 sm:order-2 shadow-xs scale-105">
              <div>
                <span className="text-3xl sm:text-4xl">👑</span>
                <span className="text-[10px] font-extrabold text-terracotta block uppercase tracking-wider mt-1">
                  1º Lugar Geral
                </span>
                <h4 className="text-sm sm:text-base font-extrabold text-coffee truncate mt-0.5">
                  {sortedLeaderboard[0].name}
                </h4>
                <span className="text-[10px] text-emerald-800 bg-emerald-100 font-bold px-1.5 py-0.5 rounded-full inline-block mt-1">
                  🔥 {sortedLeaderboard[0].streakDays} dias seguidos
                </span>
              </div>
              <div className="mt-3 pt-2 border-t border-terracotta/30">
                <span className="text-xl sm:text-2xl font-black font-mono text-terracotta tabular-nums">
                  {sortedLeaderboard[0].hoursThisWeek}h
                </span>
                <span className="text-[10px] text-coffee-muted block font-medium">
                  nesta semana ({sortedLeaderboard[0].hoursTotal}h tot.)
                </span>
              </div>
            </div>
          )}

          {/* 3º Lugar */}
          {sortedLeaderboard[2] && (
            <div className="bg-canvas p-3 sm:p-4 rounded-2xl border border-surface-border text-center flex flex-col justify-between order-3 sm:order-3 mt-4">
              <div>
                <span className="text-2xl sm:text-3xl">🥉</span>
                <span className="text-[10px] font-bold text-coffee-muted block uppercase tracking-wider mt-1">
                  3º Lugar
                </span>
                <h4 className="text-xs sm:text-sm font-bold text-coffee truncate mt-0.5">
                  {sortedLeaderboard[2].name}
                </h4>
              </div>
              <div className="mt-2 pt-2 border-t border-surface-border/60">
                <span className="text-base sm:text-lg font-extrabold font-mono text-coffee tabular-nums">
                  {sortedLeaderboard[2].hoursThisWeek}h
                </span>
                <span className="text-[10px] text-coffee-faint block">nesta semana</span>
              </div>
            </div>
          )}
        </div>

        {/* Lista Completa de Classificação */}
        <div className="space-y-2 pt-2">
          {sortedLeaderboard.map((user, idx) => {
            const rank = idx + 1;

            return (
              <div
                key={user.id}
                className={`interactive-item p-3 sm:p-3.5 rounded-2xl border flex items-center justify-between gap-3 ${
                  user.isCurrentUser
                    ? 'bg-terracotta/5 border-terracotta/30 shadow-xs'
                    : 'bg-canvas/50 border-surface-border'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-7 h-7 rounded-xl flex items-center justify-center font-mono font-bold text-xs shrink-0 ${
                      rank === 1
                        ? 'bg-amber-400 text-amber-950 shadow-xs'
                        : rank === 2
                        ? 'bg-slate-300 text-slate-800'
                        : rank === 3
                        ? 'bg-amber-600/30 text-amber-900'
                        : 'bg-canvas text-coffee-muted border border-surface-border'
                    }`}
                  >
                    #{rank}
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <h4 className="text-xs sm:text-sm font-bold text-coffee truncate">
                        {user.name}
                      </h4>
                      {user.isCurrentUser && (
                        <span className="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-terracotta text-white leading-none">
                          Você
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-coffee-muted truncate">
                      {user.currentGoal}
                    </p>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <div className="flex items-center justify-end gap-2">
                    <span className="font-mono font-extrabold text-sm sm:text-base text-coffee tabular-nums">
                      {user.hoursThisWeek}h
                    </span>
                    <span className="text-[11px] font-medium text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded-md border border-amber-200 flex items-center gap-0.5">
                      <Flame size={12} className="text-amber-600" /> {user.streakDays}d
                    </span>
                  </div>
                  <span className="text-[10px] text-coffee-faint block">
                    na semana
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Modal Adicionar Aluno */}
      {isAddUserOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-card w-full max-w-md rounded-3xl p-6 border border-surface-border shadow-xl space-y-4">
            <h3 className="text-base font-bold text-coffee">
              Adicionar Aluno / Colega ao Ranking
            </h3>

            <form onSubmit={handleAddUser} className="space-y-3 text-xs sm:text-sm">
              <div>
                <label className="block font-bold text-coffee mb-1">Nome do Colega:</label>
                <input
                  type="text"
                  required
                  value={newUserName}
                  onChange={(e) => setNewUserName(e.target.value)}
                  placeholder="Ex: Pedro Henrique"
                  className="w-full px-3 py-2 bg-canvas rounded-xl border border-surface-border text-coffee"
                />
              </div>

              <div>
                <label className="block font-bold text-coffee mb-1">Horas Estudadas na Semana:</label>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  max="100"
                  required
                  value={newUserHours}
                  onChange={(e) => setNewUserHours(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-canvas rounded-xl border border-surface-border text-coffee font-mono font-bold"
                />
              </div>

              <div>
                <label className="block font-bold text-coffee mb-1">Foco / Meta Atual:</label>
                <input
                  type="text"
                  value={newUserGoal}
                  onChange={(e) => setNewUserGoal(e.target.value)}
                  placeholder="Ex: Next.js 15 App Router & PostgreSQL"
                  className="w-full px-3 py-2 bg-canvas rounded-xl border border-surface-border text-coffee"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddUserOpen(false)}
                  className="btn-secondary-tactile px-4 py-2 rounded-xl text-xs font-bold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="btn-tactile px-4 py-2 rounded-xl text-xs font-bold"
                >
                  Salvar Colega
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
