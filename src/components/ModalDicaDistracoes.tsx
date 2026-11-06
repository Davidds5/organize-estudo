'use client';

import React, { useState } from 'react';
import { ShieldCheck, Smartphone, Apple, Check, AlertCircle } from 'lucide-react';

interface ModalDicaDistracoesProps {
  isOpen: boolean;
  onClose: (dontShowAgain: boolean) => void;
}

export function ModalDicaDistracoes({ isOpen, onClose }: ModalDicaDistracoesProps) {
  const [dontShowAgain, setDontShowAgain] = useState(false);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[110] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
      <div className="bg-[#FAF7F2] text-coffee rounded-3xl max-w-lg w-full p-6 sm:p-8 border border-surface-border shadow-2xl space-y-5 animate-scale-up">
        {/* Cabeçalho */}
        <div className="flex items-center gap-3 border-b border-surface-border/80 pb-4">
          <div className="w-10 h-10 rounded-2xl bg-terracotta/10 text-terracotta flex items-center justify-center shrink-0">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-base sm:text-lg font-extrabold text-coffee tracking-tight">
              Sessão de Foco Sem Distrações
            </h3>
            <p className="text-xs text-coffee-muted font-medium">
              Blindagem rápida recomendada no seu aparelho
            </p>
          </div>
        </div>

        {/* Passo a Passo por Aparelho */}
        <div className="space-y-3.5 text-xs">
          {/* Card Android */}
          <div className="bg-canvas p-3.5 rounded-2xl border border-surface-border space-y-1.5">
            <div className="flex items-center gap-2 font-bold text-coffee">
              <Smartphone className="w-4 h-4 text-emerald-600" />
              <span>No Android:</span>
            </div>
            <ul className="text-coffee-muted space-y-1 pl-6 list-disc">
              <li>Puxe a barra superior e ative o <strong>Não Perturbe</strong> ou <strong>Modo Foco</strong>.</li>
              <li>
                <strong>Dica Pro:</strong> Ative <em>Fixar Aplicativo</em> (Configurações &gt; Segurança) para travar esta tela e não sair acidentalmente.
              </li>
            </ul>
          </div>

          {/* Card iPhone */}
          <div className="bg-canvas p-3.5 rounded-2xl border border-surface-border space-y-1.5">
            <div className="flex items-center gap-2 font-bold text-coffee">
              <Apple className="w-4 h-4 text-terracotta" />
              <span>No iPhone / iPad:</span>
            </div>
            <ul className="text-coffee-muted space-y-1 pl-6 list-disc">
              <li>Abra a Central de Controle e ative o <strong>Foco</strong> (Não Perturbe ou Trabalho).</li>
              <li>
                <strong>Dica Pro:</strong> Ative o <em>Acesso Guiado</em> (Ajustes &gt; Acessibilidade) e dê 3 cliques no botão lateral para travar o app na tela.
              </li>
            </ul>
          </div>

          {/* Aviso Honesto e Transparente */}
          <div className="flex items-start gap-2 p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl text-amber-900 text-[11px] leading-relaxed">
            <AlertCircle className="w-4 h-4 shrink-0 text-amber-600 mt-0.5" />
            <span>
              O OrganizeEstudo roda no navegador e <strong>não possui acesso ao sistema para bloquear notificações sozinho</strong>. As etapas acima garantem seu silêncio absoluto.
            </span>
          </div>
        </div>

        {/* Checkbox Não mostrar de novo + Botão Concluir */}
        <div className="pt-2 space-y-3 border-t border-surface-border">
          <label className="flex items-center gap-2.5 text-xs text-coffee font-semibold cursor-pointer select-none">
            <input
              type="checkbox"
              checked={dontShowAgain}
              onChange={(e) => setDontShowAgain(e.target.checked)}
              className="w-4 h-4 rounded border-coffee/30 text-terracotta focus:ring-terracotta cursor-pointer accent-terracotta"
            />
            <span>Não exibir esta dica novamente ao entrar no Modo Foco</span>
          </label>

          <button
            onClick={() => onClose(dontShowAgain)}
            className="btn-tactile w-full py-3.5 rounded-2xl text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer shadow-xs"
          >
            <Check className="w-4 h-4" />
            <span>Entendi, Bora Focar!</span>
          </button>
        </div>
      </div>
    </div>
  );
}

