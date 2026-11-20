'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { X, Share2, Copy, Download, Check, Sparkles, MessageCircle } from 'lucide-react';
import { triggerHaptic } from '@/utils/haptics';

interface ModalCompartilharProgressoProps {
  isOpen: boolean;
  onClose: () => void;
  displayName: string;
  daysStudied: number;
  totalTargetDays: number;
  hoursToday: number;
  streakDays: number;
  recentTopic?: string;
}

export function ModalCompartilharProgresso({
  isOpen,
  onClose,
  displayName,
  daysStudied,
  totalTargetDays,
  hoursToday,
  streakDays,
  recentTopic,
}: ModalCompartilharProgressoProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [copied, setCopied] = useState(false);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [includeTopic, setIncludeTopic] = useState(false);
  const [customText, setCustomText] = useState('');

  const safeDisplayName = displayName?.trim() || 'Aluno';
  const progressPercent = ((daysStudied / Math.max(1, totalTargetDays)) * 100).toFixed(1);

  // Gera texto padrão seguro (SEM e-mail nem dados privados)
  const buildDefaultText = useCallback((withTopic: boolean) => {
    const topicLine = withTopic && recentTopic ? `\n📚 Foco: ${recentTopic}` : '';
    const hoursPart = hoursToday > 0 ? `${hoursToday.toFixed(1)}h de estudo hoje` : 'evoluindo com constância';
    return `Dia ${daysStudied}/${totalTargetDays} · ${hoursPart} no OrganizeEstudo!${topicLine}
⚡ Jornada: ${daysStudied} dias de 180 cumpridos
🚀 Acompanhe a jornada na comunidade Clovin DEV:
https://organize-estudo.vercel.app/cadastro?ref=share`;
  }, [daysStudied, totalTargetDays, hoursToday, recentTopic]);

  useEffect(() => {
    setCustomText(buildDefaultText(includeTopic));
  }, [buildDefaultText, includeTopic]);

  // Desenha o Card em HTML5 Canvas de alta resolução (1080x1080)
  const drawCard = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    setIsGenerating(true);

    const width = 1080;
    const height = 1080;
    canvas.width = width;
    canvas.height = height;

    // Fundo Gradiente Escuro Terroso
    const bgGrad = ctx.createLinearGradient(0, 0, width, height);
    bgGrad.addColorStop(0, '#141210');
    bgGrad.addColorStop(0.5, '#1E1A17');
    bgGrad.addColorStop(1, '#0C0A09');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // Moldura elegante e discreta (sem borda laranja pesada)
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.lineWidth = 2;
    ctx.strokeRect(32, 32, width - 64, height - 64);

    // Linha de detalhe interna
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
    ctx.lineWidth = 1;
    ctx.strokeRect(52, 52, width - 104, height - 104);

    // Top Header: Tag da Comunidade
    ctx.fillStyle = '#C85A17';
    ctx.beginPath();
    ctx.roundRect(80, 80, 420, 60, 16);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('CLOVIN DEV • JORNADA 180D', 104, 120);

    // Título Principal
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 54px sans-serif';
    ctx.fillText('Progresso de Estudo', 80, 220);

    // Big Placar Card
    ctx.fillStyle = '#26201B';
    ctx.beginPath();
    ctx.roundRect(80, 260, width - 160, 280, 28);
    ctx.fill();

    ctx.strokeStyle = 'rgba(200, 90, 23, 0.4)';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = '#A39990';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText('META OFICIAL: 180 DIAS EFETIVOS', 120, 320);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 96px sans-serif';
    ctx.fillText(`${daysStudied}`, 120, 425);

    ctx.fillStyle = '#A39990';
    ctx.font = 'bold 44px sans-serif';
    ctx.fillText(`/ ${totalTargetDays} dias`, 250 + (daysStudied > 99 ? 70 : 0), 425);

    // Barra de Progresso no Card
    const barX = 120;
    const barY = 470;
    const barW = width - 240;
    const barH = 24;

    ctx.fillStyle = '#141210';
    ctx.beginPath();
    ctx.roundRect(barX, barY, barW, barH, 12);
    ctx.fill();

    const fillW = Math.max(20, Math.min(barW, (barW * daysStudied) / totalTargetDays));
    const barGrad = ctx.createLinearGradient(barX, 0, barX + fillW, 0);
    barGrad.addColorStop(0, '#C85A17');
    barGrad.addColorStop(1, '#E67E22');
    ctx.fillStyle = barGrad;
    ctx.beginPath();
    ctx.roundRect(barX, barY, fillW, barH, 12);
    ctx.fill();

    // 3 Cards de Métricas (Sem blocos com zeros)
    const metricsY = 580;
    const cardW = 280;
    const cardH = 180;
    const gap = 30;

    const cards = [
      hoursToday > 0
        ? { label: 'FOCO HOJE', value: `${hoursToday.toFixed(1)}h`, icon: '⏱️' }
        : { label: 'DIAS BASE', value: `${daysStudied} dias`, icon: '🎯' },
      streakDays > 0
        ? { label: 'SEQUÊNCIA', value: `${streakDays} dias`, icon: '⚡' }
        : { label: 'META TOTAL', value: `${totalTargetDays}d`, icon: '📅' },
      { label: 'PROGRESSO', value: `${progressPercent}%`, icon: '📈' },
    ];

    cards.forEach((c, i) => {
      const cx = 80 + i * (cardW + gap);
      ctx.fillStyle = '#1D1916';
      ctx.beginPath();
      ctx.roundRect(cx, metricsY, cardW, cardH, 20);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.font = '32px sans-serif';
      ctx.fillText(c.icon, cx + 24, metricsY + 54);

      ctx.fillStyle = '#A39990';
      ctx.font = 'bold 20px sans-serif';
      ctx.fillText(c.label, cx + 76, metricsY + 50);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 44px sans-serif';
      ctx.fillText(c.value, cx + 24, metricsY + 125);
    });

    // Foco Recente ou Lema da Comunidade
    ctx.fillStyle = '#1D1916';
    ctx.beginPath();
    ctx.roundRect(80, 800, width - 160, 110, 20);
    ctx.fill();

    ctx.fillStyle = '#C85A17';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText(includeTopic && recentTopic ? 'FOCO ATUAL:' : 'JORNADA 180 DIAS:', 110, 842);

    ctx.fillStyle = '#E5E1DA';
    ctx.font = 'bold 28px sans-serif';
    const topicText = includeTopic && recentTopic
      ? recentTopic
      : 'Constância e Foco Diário • Comunidade Clovin DEV';
    ctx.fillText(topicText.slice(0, 48), 110, 882);

    // Rodapé do Card
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText(`Aluno: @${safeDisplayName}`, 80, 970);

    ctx.fillStyle = '#A39990';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('organize-estudo.vercel.app', width - 420, 970);

    try {
      const dataUrl = canvas.toDataURL('image/png');
      setImageUrl(dataUrl);
    } catch (err) {
      console.error('Erro ao gerar imagem:', err);
    } finally {
      setIsGenerating(false);
    }
  }, [daysStudied, totalTargetDays, hoursToday, streakDays, progressPercent, recentTopic, safeDisplayName, includeTopic]);

  useEffect(() => {
    if (isOpen) {
      setTimeout(drawCard, 100);
    }
  }, [isOpen, drawCard]);

  if (!isOpen) return null;

  // Compartilhamento Nativo com Fallback
  const handleNativeShare = async () => {
    triggerHaptic(15);
    try {
      if (typeof navigator !== 'undefined' && navigator.share) {
        const canvas = canvasRef.current;
        if (canvas && navigator.canShare) {
          canvas.toBlob(async (blob) => {
            if (blob) {
              const file = new File([blob], `progresso-dia-${daysStudied}.png`, { type: 'image/png' });
              if (navigator.canShare({ files: [file] })) {
                await navigator.share({
                  title: `Meu Progresso • Dia ${daysStudied}/180`,
                  text: customText,
                  files: [file],
                });
                return;
              }
            }
            await navigator.share({
              title: `Meu Progresso • Dia ${daysStudied}/180`,
              text: customText,
              url: 'https://organize-estudo.vercel.app/cadastro?ref=share',
            });
          });
          return;
        }

        await navigator.share({
          title: `Meu Progresso • Dia ${daysStudied}/180`,
          text: customText,
          url: 'https://organize-estudo.vercel.app/cadastro?ref=share',
        });
      } else {
        handleCopyText();
      }
    } catch (err: unknown) {
      if ((err as Error)?.name !== 'AbortError') {
        handleCopyText();
      }
    }
  };

  const handleCopyText = async () => {
    triggerHaptic(10);
    try {
      await navigator.clipboard.writeText(customText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Ignora erro de clipboard
    }
  };

  const handleDownloadImage = () => {
    triggerHaptic(15);
    if (!imageUrl) return;
    const a = document.createElement('a');
    a.href = imageUrl;
    a.download = `progresso-estudo-dia-${daysStudied}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleWhatsApp = () => {
    triggerHaptic(10);
    const url = `https://api.whatsapp.com/send?text=${encodeURIComponent(customText)}`;
    window.open(url, '_blank');
  };

  const handleLinkedIn = () => {
    triggerHaptic(10);
    handleCopyText();
    const url = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(
      'https://organize-estudo.vercel.app/cadastro?ref=linkedin'
    )}`;
    window.open(url, '_blank');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs animate-modal-backdrop">
      <div className="bg-card w-full max-w-lg rounded-3xl p-5 sm:p-6 border border-surface-border shadow-2xl space-y-4 max-h-[92vh] overflow-y-auto animate-modal-card">
        {/* Cabeçalho */}
        <div className="flex items-center justify-between border-b border-surface-border pb-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-terracotta text-white flex items-center justify-center">
              <Share2 size={16} />
            </div>
            <div>
              <h3 className="text-base font-bold text-coffee">Compartilhar Progresso</h3>
              <p className="text-[11px] text-coffee-muted">Pronto para WhatsApp, Stories e LinkedIn</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-xl text-coffee-muted hover:text-coffee cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Prévia do Card (Canvas oculto gerando preview) */}
        <canvas ref={canvasRef} className="hidden" />

        {imageUrl && (
          <div className="relative rounded-2xl overflow-hidden border border-surface-border bg-stone-900 shadow-inner group">
            <img
              src={imageUrl}
              alt="Prévia do Card de Progresso"
              className="w-full h-auto aspect-square object-contain"
            />
            <div className="absolute bottom-2 right-2 flex items-center gap-1.5 bg-black/70 backdrop-blur-md px-2.5 py-1 rounded-lg text-[10px] text-white/90">
              <Sparkles size={11} className="text-terracotta" />
              <span>Card 1080x1080 para Stories/Post</span>
            </div>
          </div>
        )}

        {/* Opção para incluir título da matéria/aula */}
        {recentTopic && (
          <label className="flex items-center gap-2 text-xs text-coffee font-medium cursor-pointer select-none">
            <input
              type="checkbox"
              checked={includeTopic}
              onChange={(e) => setIncludeTopic(e.target.checked)}
              className="w-4 h-4 rounded text-terracotta accent-[#C85A17] cursor-pointer"
            />
            <span>Incluir título da matéria/aula no card e no texto</span>
          </label>
        )}

        {/* Prévia do Texto Editável */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-coffee flex items-center justify-between">
            <span>Mensagem Pronta (Editável):</span>
            {copied && <span className="text-emerald-700 text-[11px] font-bold">Copiado ✓</span>}
          </label>
          <textarea
            value={customText}
            onChange={(e) => setCustomText(e.target.value)}
            rows={5}
            className="w-full p-3 bg-canvas rounded-xl border border-surface-border text-xs text-coffee font-mono leading-relaxed resize-none focus:outline-none focus:border-terracotta transition-colors"
          />
        </div>

        {/* Botões de Ação */}
        <div className="grid grid-cols-2 gap-2 pt-1">
          <button
            onClick={handleNativeShare}
            className="btn-tactile col-span-2 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer shadow-sm"
          >
            <Share2 size={15} />
            <span>Compartilhar (Instagram / WhatsApp)</span>
          </button>

          <button
            onClick={handleWhatsApp}
            className="btn-secondary-tactile py-2 rounded-xl text-xs font-bold text-emerald-800 bg-emerald-50 border-emerald-300 hover:border-emerald-500 flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <MessageCircle size={14} className="text-emerald-700" />
            <span>WhatsApp</span>
          </button>

          <button
            onClick={handleLinkedIn}
            className="btn-secondary-tactile py-2 rounded-xl text-xs font-bold text-sky-800 bg-sky-50 border-sky-300 hover:border-sky-500 flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <svg className="w-3.5 h-3.5 fill-sky-700" viewBox="0 0 24 24">
              <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z"/>
            </svg>
            <span>LinkedIn</span>
          </button>

          <button
            onClick={handleCopyText}
            className="btn-secondary-tactile py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            {copied ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
            <span>{copied ? 'Texto Copiado!' : 'Copiar Texto'}</span>
          </button>

          <button
            onClick={handleDownloadImage}
            disabled={isGenerating || !imageUrl}
            className="btn-secondary-tactile py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Download size={14} />
            <span>Baixar Imagem</span>
          </button>
        </div>
      </div>
    </div>
  );
}
