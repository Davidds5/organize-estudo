/**
 * Gerador de áudio para Pomodoro usando Web Audio API puro.
 * Sem arquivos externos, sem dependências de rede, sem direitos autorais.
 * Funciona offline e com zero latência.
 */

export type PomodoroSoundType = 'clock' | 'wood' | 'brown' | 'silence';

class PomodoroAudioManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private brownNoiseSource: AudioBufferSourceNode | null = null;
  private brownNoiseGain: GainNode | null = null;
  private isBrownPlaying = false;

  private getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;

    if (!this.ctx) {
      const AudioCtxClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtxClass) {
        this.ctx = new AudioCtxClass();
      }
    }

    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {
        // Aguarda próxima interação do usuário
      });
    }

    return this.ctx;
  }

  /**
   * Garante inicialização no primeiro clique (exigência dos navegadores).
   */
  public async resume(): Promise<void> {
    const ctx = this.getContext();
    if (ctx && ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {
        // Silêncio
      }
    }
  }

  /**
   * Toca o tique-taque sintetizado do segundo atual.
   * @param soundType Tipo de som ('clock' | 'wood' | 'silence')
   * @param isEvenSecond Alternância de tom para simular "tic... tac..."
   * @param volume 0 a 100
   */
  public playTick(soundType: PomodoroSoundType, isEvenSecond: boolean, volume = 50): void {
    if (soundType === 'silence' || soundType === 'brown') return;
    if (volume <= 0) return;

    const ctx = this.getContext();
    if (!ctx) return;

    const gainFactor = Math.max(0.01, Math.min(1, volume / 100));
    const now = ctx.currentTime;

    if (soundType === 'clock') {
      // Tic-tac mecânico refinado com ruído branco filtrado e oscilador sutil
      const osc = ctx.createOscillator();
      const bandpass = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      bandpass.type = 'bandpass';
      // Alterna frequências para tic (mais agudo) e tac (mais grave)
      bandpass.frequency.setValueAtTime(isEvenSecond ? 1200 : 900, now);
      bandpass.Q.setValueAtTime(6, now);

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(isEvenSecond ? 880 : 660, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.25 * gainFactor, now + 0.003);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.025);

      osc.connect(bandpass);
      bandpass.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 0.03);
    } else if (soundType === 'wood') {
      // Relógio de madeira / Bloco acústico tátil
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(900, now);
      filter.Q.setValueAtTime(3, now);

      osc.type = 'sine';
      // Pitch drop característico de madeira percussiva
      const startFreq = isEvenSecond ? 480 : 380;
      const endFreq = isEvenSecond ? 280 : 210;
      osc.frequency.setValueAtTime(startFreq, now);
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + 0.04);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.35 * gainFactor, now + 0.002);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 0.055);
    }
  }

  /**
   * Inicia ruído marrom (Brown Noise) relaxante em loop para foco profundo.
   */
  public startBrownNoise(volume = 50): void {
    if (this.isBrownPlaying) return;
    const ctx = this.getContext();
    if (!ctx) return;

    try {
      const bufferSize = ctx.sampleRate * 4; // 4 segundos de loop
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);

      let lastOut = 0.0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        // Integração de ruído branco -> brownian noise
        lastOut = (lastOut + 0.02 * white) / 1.02;
        data[i] = lastOut * 3.5; // Ganho normalizado
      }

      this.brownNoiseSource = ctx.createBufferSource();
      this.brownNoiseSource.buffer = buffer;
      this.brownNoiseSource.loop = true;

      // Filtro suave para cortar frequências ásperas
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(450, ctx.currentTime);

      this.brownNoiseGain = ctx.createGain();
      const gainFactor = Math.max(0.01, Math.min(1, volume / 100)) * 0.4;
      this.brownNoiseGain.gain.setValueAtTime(gainFactor, ctx.currentTime);

      this.brownNoiseSource.connect(filter);
      filter.connect(this.brownNoiseGain);
      this.brownNoiseGain.connect(ctx.destination);

      this.brownNoiseSource.start();
      this.isBrownPlaying = true;
    } catch {
      // Ignora erro
    }
  }

  /**
   * Ajusta o volume do ruído marrom em tempo real.
   */
  public setBrownNoiseVolume(volume: number): void {
    if (this.brownNoiseGain && this.ctx) {
      const gainFactor = Math.max(0.001, Math.min(1, volume / 100)) * 0.4;
      this.brownNoiseGain.gain.setValueAtTime(gainFactor, this.ctx.currentTime);
    }
  }

  /**
   * Para o ruído marrom contínuo.
   */
  public stopBrownNoise(): void {
    if (!this.isBrownPlaying) return;
    try {
      if (this.brownNoiseSource) {
        this.brownNoiseSource.stop();
        this.brownNoiseSource.disconnect();
        this.brownNoiseSource = null;
      }
      this.isBrownPlaying = false;
    } catch {
      // Ignora erro
    }
  }

  /**
   * Som de término: Sino/Gongo tibetano suave e elegante (528 Hz + harmônicos).
   */
  public playFinishChime(volume = 70): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const gainFactor = Math.max(0.05, Math.min(1, volume / 100));
    const now = ctx.currentTime;

    // Frequências harmônicas do sino (Frequência Solfeggio 528Hz)
    const freqs = [528, 1056, 1584];
    const weights = [0.45, 0.25, 0.1];

    freqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);

      const amp = weights[idx] * gainFactor;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(amp, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 2.5);
    });
  }
}

// Instância singleton para uso em toda a aplicação
export const pomodoroAudio = new PomodoroAudioManager();

