class SoundEngine {
  private ctx: AudioContext | null = null;
  public enabled = true;
  private lastShootTime = 0;
  private lastHitTime = 0;

  private getCtx(): AudioContext | null {
    if (!this.enabled) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.08,
    delay = 0
  ): void {
    const ctx = this.getCtx();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public play(
    event:
      | 'place'
      | 'gem'
      | 'upgrade'
      | 'shoot'
      | 'hit'
      | 'kill'
      | 'bomb'
      | 'wave'
      | 'accessory'
      | 'victory'
      | 'defeat'
      | 'life_lost'
  ): void {
    if (!this.enabled) return;
    const nowMs = performance.now();

    switch (event) {
      case 'place':
        this.playTone(220, 390, 0.11, 'triangle', 0.12);
        this.playTone(440, 520, 0.09, 'sine', 0.07, 0.05);
        break;
      case 'gem':
        this.playTone(587, 880, 0.12, 'sine', 0.09);
        this.playTone(880, 1175, 0.16, 'triangle', 0.07, 0.07);
        break;
      case 'upgrade':
        this.playTone(440, 554, 0.1, 'triangle', 0.09, 0);
        this.playTone(554, 659, 0.1, 'triangle', 0.09, 0.07);
        this.playTone(659, 880, 0.18, 'sine', 0.1, 0.14);
        break;
      case 'shoot':
        if (nowMs - this.lastShootTime < 75) return;
        this.lastShootTime = nowMs;
        this.playTone(520 + Math.random() * 140, 260, 0.06, 'sine', 0.035);
        break;
      case 'hit':
        if (nowMs - this.lastHitTime < 85) return;
        this.lastHitTime = nowMs;
        this.playTone(280, 170, 0.05, 'triangle', 0.03);
        break;
      case 'kill':
        this.playTone(500, 740, 0.08, 'sine', 0.055);
        break;
      case 'bomb':
        this.playTone(170, 48, 0.24, 'sawtooth', 0.09);
        break;
      case 'wave':
        this.playTone(392, 392, 0.12, 'triangle', 0.09, 0);
        this.playTone(523, 523, 0.18, 'triangle', 0.1, 0.11);
        break;
      case 'accessory':
        this.playTone(659, 784, 0.11, 'sine', 0.09, 0);
        this.playTone(784, 1046, 0.2, 'sine', 0.1, 0.09);
        break;
      case 'life_lost':
        this.playTone(240, 120, 0.22, 'sawtooth', 0.09);
        break;
      case 'victory':
        [523, 659, 784, 1046].forEach((n, i) => this.playTone(n, n * 1.02, 0.22, 'triangle', 0.1, i * 0.1));
        break;
      case 'defeat':
        [330, 294, 247, 196].forEach((n, i) => this.playTone(n, n * 0.96, 0.24, 'sawtooth', 0.07, i * 0.12));
        break;
    }
  }
}

export const soundEngine = new SoundEngine();
