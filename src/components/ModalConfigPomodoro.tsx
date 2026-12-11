'use client';

import React, { useState, useRef } from 'react';
import {
  Settings2,
  Clock,
  Volume2,
  Image as ImageIcon,
  Upload,
  Trash2,
  Check,
  X,
  Sliders,
  Shield,
  Play,
} from 'lucide-react';
import {
  PomodoroPreferences,
  WALLPAPER_PRESETS,
  processAndOptimizeImage,
  saveCustomWallpaper,
  deleteCustomWallpaper,
} from '@/utils/pomodoroStorage';
import { pomodoroAudio, PomodoroSoundType } from '@/utils/pomodoroAudio';
import { PomodoroConfig } from '@/types';

interface ModalConfigPomodoroProps {
  isOpen: boolean;
  onClose: () => void;
  config: PomodoroConfig;
  onSaveConfig: (newConfig: PomodoroConfig) => void;
  prefs: PomodoroPreferences;
  onSavePrefs: (newPrefs: PomodoroPreferences) => void;
  customWallpaperUrl: string | null;
  onCustomWallpaperChange: (url: string | null) => void;
  isDemo?: boolean;
}

type TabKey = 'times' | 'sounds' | 'wallpaper';

export function ModalConfigPomodoro({
  isOpen,
  onClose,
  config,
  onSaveConfig,
  prefs,
  onSavePrefs,
  customWallpaperUrl,
  onCustomWallpaperChange,
  isDemo = false,
}: ModalConfigPomodoroProps) {
  const [activeTab, setActiveTab] = useState<TabKey>('times');

  // Estado local para tempos
  const [focusMin, setFocusMin] = useState(config.focusMinutes || 30);
  const [breakMin, setBreakMin] = useState(config.shortBreakMinutes || 5);
  const [longBreakMin, setLongBreakMin] = useState(config.longBreakMinutes || 15);
  const [cyclesBeforeLongBreak, setCyclesBeforeLongBreak] = useState(config.cyclesBeforeLongBreak || 4);

  // Estado local para preferências
  const [localPrefs, setLocalPrefs] = useState<PomodoroPreferences>(prefs);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleTestSound = (type: PomodoroSoundType) => {
    pomodoroAudio.resume().then(() => {
      if (type === 'brown') {
        pomodoroAudio.startBrownNoise(localPrefs.soundVolume);
        setTimeout(() => pomodoroAudio.stopBrownNoise(), 2000);
      } else if (type === 'silence') {
        // Nada
      } else {
        pomodoroAudio.playTick(type, true, localPrefs.soundVolume);
        setTimeout(() => {
          pomodoroAudio.playTick(type, false, localPrefs.soundVolume);
        }, 350);
      }
    });
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    setUploadError(null);

    try {
      const optimizedDataUrl = await processAndOptimizeImage(file);
      if (!isDemo) await saveCustomWallpaper(optimizedDataUrl);
      onCustomWallpaperChange(optimizedDataUrl);
      setLocalPrefs((prev) => ({ ...prev, wallpaperId: 'custom' }));
    } catch (err: any) {
      setUploadError(err.message || 'Erro ao processar imagem.');
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleRemoveCustomWallpaper = async () => {
    if (!isDemo) await deleteCustomWallpaper();
    onCustomWallpaperChange(null);
    setLocalPrefs((prev) => ({
      ...prev,
      wallpaperId: prev.wallpaperId === 'custom' ? 'preset-terracotta' : prev.wallpaperId,
    }));
  };

  const handleSaveAll = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveConfig({
      focusMinutes: Math.max(1, focusMin),
      shortBreakMinutes: Math.max(1, breakMin),
      longBreakMinutes: Math.max(1, longBreakMin),
      cyclesBeforeLongBreak: Math.max(1, cyclesBeforeLongBreak),
    });
    onSavePrefs(localPrefs);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[120] bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 animate-fade-in overflow-y-auto">
      <div className="bg-[#FAF7F2] text-coffee rounded-3xl max-w-lg w-full border border-surface-border shadow-2xl my-auto overflow-hidden animate-scale-up">
        {/* Cabeçalho */}
        <div className="px-5 sm:px-6 py-4 border-b border-surface-border flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-terracotta/10 text-terracotta flex items-center justify-center">
              <Settings2 className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-extrabold text-coffee">
                Ajustes do Pomodoro
              </h3>
              <p className="text-[11px] text-coffee-muted">Tempos, áudio e clima motivacional</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-black/5 text-coffee-muted hover:text-coffee transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center cursor-pointer"
            aria-label="Fechar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Sub-abas de Navegação Interna */}
        <div className="flex items-center gap-1 px-5 pt-3 bg-card border-b border-surface-border">
          <button
            type="button"
            onClick={() => setActiveTab('times')}
            className={`flex-1 py-2 text-xs font-bold flex items-center justify-center gap-1.5 border-b-2 transition-all cursor-pointer ${
              activeTab === 'times'
                ? 'border-terracotta text-terracotta'
                : 'border-transparent text-coffee-muted hover:text-coffee'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Tempos</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('sounds')}
            className={`flex-1 py-2 text-xs font-bold flex items-center justify-center gap-1.5 border-b-2 transition-all cursor-pointer ${
              activeTab === 'sounds'
                ? 'border-terracotta text-terracotta'
                : 'border-transparent text-coffee-muted hover:text-coffee'
            }`}
          >
            <Volume2 className="w-3.5 h-3.5" />
            <span>Sons & Tique</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('wallpaper')}
            className={`flex-1 py-2 text-xs font-bold flex items-center justify-center gap-1.5 border-b-2 transition-all cursor-pointer ${
              activeTab === 'wallpaper'
                ? 'border-terracotta text-terracotta'
                : 'border-transparent text-coffee-muted hover:text-coffee'
            }`}
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span>Fundo & Visual</span>
          </button>
        </div>

        {/* Conteúdo com rolagem se necessário */}
        <form onSubmit={handleSaveAll} className="p-5 sm:p-6 space-y-4 max-h-[70vh] overflow-y-auto">
          {/* ==============================================================
              ABA 1: TEMPOS (MINUTOS)
              ============================================================== */}
          {activeTab === 'times' && (
            <div className="space-y-3.5 text-xs">
              <div className="bg-canvas p-3.5 rounded-2xl border border-surface-border space-y-1">
                <label className="font-bold text-coffee block">🎯 Bloco de Foco (minutos):</label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={5}
                    max={120}
                    value={focusMin}
                    onChange={(e) => setFocusMin(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-white rounded-xl border border-surface-border font-mono font-bold text-coffee text-sm focus:outline-none focus:border-terracotta"
                  />
                  <span className="font-mono text-coffee-muted font-bold">min</span>
                </div>
                <p className="text-[11px] text-coffee-muted">Padrão Clovin Tátil: 30 minutos.</p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="bg-canvas p-3.5 rounded-2xl border border-surface-border space-y-1">
                  <label className="font-bold text-coffee block">☕ Descanso Curto:</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={1}
                      max={30}
                      value={breakMin}
                      onChange={(e) => setBreakMin(Number(e.target.value))}
                      className="w-full px-3 py-2 bg-white rounded-xl border border-surface-border font-mono font-bold text-coffee text-sm focus:outline-none focus:border-terracotta"
                    />
                    <span className="font-mono text-coffee-muted font-bold">min</span>
                  </div>
                  <p className="text-[11px] text-coffee-muted">Padrão: 5 min.</p>
                </div>

                <div className="bg-canvas p-3.5 rounded-2xl border border-surface-border space-y-1">
                  <label className="font-bold text-coffee block">🌴 Descanso Longo:</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={5}
                      max={60}
                      value={longBreakMin}
                      onChange={(e) => setLongBreakMin(Number(e.target.value))}
                      className="w-full px-3 py-2 bg-white rounded-xl border border-surface-border font-mono font-bold text-coffee text-sm focus:outline-none focus:border-terracotta"
                    />
                    <span className="font-mono text-coffee-muted font-bold">min</span>
                  </div>
                  <p className="text-[11px] text-coffee-muted">Padrão: 15 min.</p>
                </div>
              </div>

              <div className="bg-canvas p-3.5 rounded-2xl border border-surface-border space-y-1">
                <label className="font-bold text-coffee block">
                  🍅 Ciclos antes do Descanso Longo:
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={2}
                    max={12}
                    value={cyclesBeforeLongBreak}
                    onChange={(e) => setCyclesBeforeLongBreak(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-white rounded-xl border border-surface-border font-mono font-bold text-coffee text-sm focus:outline-none focus:border-terracotta"
                  />
                  <span className="font-mono text-coffee-muted font-bold">ciclos</span>
                </div>
              </div>
            </div>
          )}

          {/* ==============================================================
              ABA 2: SONS & TIQUE-TAQUE (WEB AUDIO API)
              ============================================================== */}
          {activeTab === 'sounds' && (
            <div className="space-y-3.5 text-xs">
              {/* Toggle Som Geral */}
              <div className="bg-canvas p-3.5 rounded-2xl border border-surface-border flex items-center justify-between">
                <div>
                  <span className="font-bold text-coffee block">Ativar Som de Foco</span>
                  <span className="text-[11px] text-coffee-muted">
                    Sintetizado via Web Audio API (sem arquivos externos)
                  </span>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={localPrefs.soundEnabled}
                    onChange={(e) =>
                      setLocalPrefs((prev) => ({ ...prev, soundEnabled: e.target.checked }))
                    }
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-coffee/20 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-coffee/20 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-terracotta" />
                </label>
              </div>

              {/* Escolha do Som */}
              <div className="bg-canvas p-3.5 rounded-2xl border border-surface-border space-y-2">
                <label className="font-bold text-coffee block">Tipo de Som:</label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: 'clock', label: 'Relógio Digital (Tic-Tac)', desc: 'Metrônomo preciso' },
                    { id: 'wood', label: 'Relógio de Madeira', desc: 'Clique acústico suave' },
                    { id: 'brown', label: 'Ruído Suave (Marrom)', desc: 'Foco contínuo relaxante' },
                    { id: 'silence', label: 'Silêncio Absoluto', desc: 'Zero tique-taque' },
                  ].map((s) => {
                    const isSelected = localPrefs.soundType === s.id;
                    return (
                      <div
                        key={s.id}
                        onClick={() => {
                          setLocalPrefs((prev) => ({
                            ...prev,
                            soundType: s.id as PomodoroSoundType,
                          }));
                          handleTestSound(s.id as PomodoroSoundType);
                        }}
                        className={`p-2.5 rounded-xl border text-left cursor-pointer transition-all flex flex-col justify-between ${
                          isSelected
                            ? 'border-terracotta bg-terracotta/10 text-coffee'
                            : 'border-surface-border hover:border-coffee/30 bg-white'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-xs">{s.label}</span>
                          {isSelected && <Check className="w-3.5 h-3.5 text-terracotta shrink-0" />}
                        </div>
                        <span className="text-[10px] text-coffee-muted mt-1">{s.desc}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Volume Slider */}
              <div className="bg-canvas p-3.5 rounded-2xl border border-surface-border space-y-2">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-coffee flex items-center gap-1.5">
                    <Sliders className="w-3.5 h-3.5 text-terracotta" />
                    <span>Volume do Áudio:</span>
                  </label>
                  <span className="font-mono font-bold text-coffee text-xs">
                    {localPrefs.soundVolume}%
                  </span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={100}
                  step={5}
                  value={localPrefs.soundVolume}
                  onChange={(e) => {
                    const vol = Number(e.target.value);
                    setLocalPrefs((prev) => ({ ...prev, soundVolume: vol }));
                    pomodoroAudio.setBrownNoiseVolume(vol);
                  }}
                  className="w-full accent-terracotta cursor-pointer"
                />
                <button
                  type="button"
                  onClick={() => handleTestSound(localPrefs.soundType)}
                  className="btn-secondary-tactile text-[11px] py-1 px-2.5 rounded-lg flex items-center gap-1 font-bold cursor-pointer"
                >
                  <Play className="w-3 h-3 fill-current" />
                  <span>Testar som atual</span>
                </button>
              </div>

              {/* Opção Tocar no Descanso */}
              <label className="bg-canvas p-3 rounded-xl border border-surface-border flex items-center justify-between cursor-pointer">
                <span className="font-semibold text-coffee">Tocar tique também durante o Descanso</span>
                <input
                  type="checkbox"
                  checked={localPrefs.playInBreak}
                  onChange={(e) =>
                    setLocalPrefs((prev) => ({ ...prev, playInBreak: e.target.checked }))
                  }
                  className="w-4 h-4 rounded text-terracotta accent-terracotta cursor-pointer"
                />
              </label>
            </div>
          )}

          {/* ==============================================================
              ABA 3: IMAGEM DE FUNDO MOTIVACIONAL & VISUAL
              ============================================================== */}
          {activeTab === 'wallpaper' && (
            <div className="space-y-3.5 text-xs">
              {/* Galeria de Presets */}
              <div className="space-y-1.5">
                <span className="font-bold text-coffee block">Fundos Padrão (Sem Direitos Autorais):</span>
                <div className="grid grid-cols-3 gap-2">
                  {WALLPAPER_PRESETS.map((preset) => {
                    const isSelected = localPrefs.wallpaperId === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() =>
                          setLocalPrefs((prev) => ({ ...prev, wallpaperId: preset.id as any }))
                        }
                        className={`h-16 rounded-xl border-2 transition-all p-1.5 flex flex-col justify-end text-left relative overflow-hidden cursor-pointer ${
                          isSelected ? 'border-terracotta scale-102 shadow-xs' : 'border-surface-border'
                        }`}
                        style={{ background: preset.cssBackground }}
                      >
                        <span className="relative z-10 text-[10px] font-bold text-white drop-shadow-md truncate w-full">
                          {preset.name}
                        </span>
                        {isSelected && (
                          <div className="absolute top-1 right-1 w-4 h-4 rounded-full bg-terracotta text-white flex items-center justify-center">
                            <Check className="w-2.5 h-2.5" />
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Imagem Personalizada (IndexedDB) */}
              <div className="bg-canvas p-3.5 rounded-2xl border border-surface-border space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-coffee flex items-center gap-1.5">
                    <Upload className="w-3.5 h-3.5 text-terracotta" />
                    <span>Sua Própria Imagem (JPG, PNG, WebP):</span>
                  </span>
                  {customWallpaperUrl && (
                    <button
                      type="button"
                      onClick={handleRemoveCustomWallpaper}
                      className="text-red-700 hover:text-red-800 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Remover</span>
                    </button>
                  )}
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileUpload}
                  className="hidden"
                />

                {customWallpaperUrl ? (
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    className={`h-20 rounded-xl border-2 transition-all cursor-pointer relative overflow-hidden flex items-center justify-center ${
                      localPrefs.wallpaperId === 'custom'
                        ? 'border-terracotta'
                        : 'border-surface-border'
                    }`}
                    style={{
                      backgroundImage: `url(${customWallpaperUrl})`,
                      backgroundSize: 'cover',
                      backgroundPosition: 'center',
                    }}
                  >
                    <div className="absolute inset-0 bg-black/40 flex items-center justify-center text-white text-xs font-bold gap-1.5">
                      <Upload className="w-4 h-4" />
                      <span>Trocar imagem</span>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isUploading}
                    className="w-full py-3 border-2 border-dashed border-surface-border rounded-xl text-center hover:border-terracotta transition-colors flex flex-col items-center justify-center gap-1 text-coffee-muted hover:text-coffee cursor-pointer"
                  >
                    <Upload className="w-5 h-5 text-terracotta" />
                    <span className="font-bold text-xs">
                      {isUploading ? 'Processando imagem...' : 'Carregar imagem (máx. 5 MB)'}
                    </span>
                    <span className="text-[10px] text-coffee-muted">
                      Redimensionada automaticamente para 1600px
                    </span>
                  </button>
                )}

                {uploadError && (
                  <p className="text-red-600 text-[11px] font-semibold">{uploadError}</p>
                )}

                <div className="flex items-center gap-1.5 text-[10px] text-coffee-muted bg-white p-2 rounded-lg border border-surface-border">
                  <Shield className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>
                    Salvo 100% no seu navegador (IndexedDB). Zero envio a servidores externos.
                  </span>
                </div>
              </div>

              {/* Sliders de Transparência e Desfoque */}
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-canvas p-3 rounded-xl border border-surface-border space-y-1">
                  <div className="flex justify-between font-bold text-coffee text-[11px]">
                    <span>Opacidade:</span>
                    <span className="font-mono">{localPrefs.wallpaperOpacity}%</span>
                  </div>
                  <input
                    type="range"
                    min={10}
                    max={60}
                    step={5}
                    value={localPrefs.wallpaperOpacity}
                    onChange={(e) =>
                      setLocalPrefs((prev) => ({
                        ...prev,
                        wallpaperOpacity: Number(e.target.value),
                      }))
                    }
                    className="w-full accent-terracotta cursor-pointer"
                  />
                </div>

                <div className="bg-canvas p-3 rounded-xl border border-surface-border space-y-1">
                  <div className="flex justify-between font-bold text-coffee text-[11px]">
                    <span>Desfoque:</span>
                    <span className="font-mono">{localPrefs.wallpaperBlur}px</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={16}
                    step={1}
                    value={localPrefs.wallpaperBlur}
                    onChange={(e) =>
                      setLocalPrefs((prev) => ({
                        ...prev,
                        wallpaperBlur: Number(e.target.value),
                      }))
                    }
                    className="w-full accent-terracotta cursor-pointer"
                  />
                </div>
              </div>

              {/* Frase Motivacional Customizada */}
              <div className="bg-canvas p-3.5 rounded-2xl border border-surface-border space-y-1">
                <div className="flex justify-between text-xs">
                  <label className="font-bold text-coffee">Frase Motivacional (Máx. 80 chars):</label>
                  <span className="font-mono text-coffee-muted text-[10px]">
                    {localPrefs.motivationalQuote.length}/80
                  </span>
                </div>
                <input
                  type="text"
                  maxLength={80}
                  value={localPrefs.motivationalQuote}
                  onChange={(e) =>
                    setLocalPrefs((prev) => ({ ...prev, motivationalQuote: e.target.value }))
                  }
                  placeholder="Ex: Persistência supera talento todos os dias."
                  className="w-full px-3 py-2 bg-white rounded-xl border border-surface-border text-xs text-coffee focus:outline-none focus:border-terracotta"
                />
              </div>

              {/* Opções de visualização */}
              <div className="space-y-2">
                <label className="bg-canvas p-3 rounded-xl border border-surface-border flex items-center justify-between cursor-pointer">
                  <span className="font-semibold text-coffee">Aplicar também no card do Pomodoro</span>
                  <input
                    type="checkbox"
                    checked={localPrefs.applyToCard}
                    onChange={(e) =>
                      setLocalPrefs((prev) => ({ ...prev, applyToCard: e.target.checked }))
                    }
                    className="w-4 h-4 rounded text-terracotta accent-terracotta cursor-pointer"
                  />
                </label>

                <label className="bg-canvas p-3 rounded-xl border border-surface-border flex items-center justify-between cursor-pointer">
                  <div>
                    <span className="font-semibold text-coffee block">Modo OLED Escuro</span>
                    <span className="text-[10px] text-coffee-muted">Fundo preto e timer terracota (economiza bateria)</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={localPrefs.darkModeOled}
                    onChange={(e) =>
                      setLocalPrefs((prev) => ({ ...prev, darkModeOled: e.target.checked }))
                    }
                    className="w-4 h-4 rounded text-terracotta accent-terracotta cursor-pointer"
                  />
                </label>
              </div>
            </div>
          )}

          {/* Rodapé do Formulário */}
          <div className="pt-3 border-t border-surface-border flex justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="btn-secondary-tactile px-4 py-2.5 rounded-xl text-xs font-bold cursor-pointer"
            >
              Cancelar
            </button>

            <button
              type="submit"
              className="btn-tactile px-5 py-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <Check className="w-4 h-4" />
              <span>Salvar Preferências</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
