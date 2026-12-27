class NexusSoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  setMuted(muted: boolean) {
    this.muted = muted;
  }

  isMuted(): boolean {
    return this.muted;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.04,
    endFreq?: number
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playStep() {
    this.playTone(210 + Math.random() * 35, 0.045, 'triangle', 0.018, 150);
  }

  playPlace() {
    this.playTone(340, 0.09, 'triangle', 0.045, 480);
  }

  playRotate() {
    this.playTone(420, 0.06, 'sine', 0.03, 520);
  }

  playRemove() {
    this.playTone(320, 0.09, 'triangle', 0.035, 210);
  }

  playChat() {
    this.playTone(520, 0.08, 'sine', 0.03, 660);
  }

  playSwitch() {
    this.playTone(460, 0.05, 'square', 0.015, 340);
  }

  playClick() {
    this.playTone(540, 0.04, 'triangle', 0.022, 420);
  }

  playPortal() {
    this.playTone(392, 0.14, 'sine', 0.04, 523.25);
    setTimeout(() => this.playTone(523.25, 0.18, 'sine', 0.035, 659.25), 75);
  }

  playSecretUnlock() {
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((n, idx) => {
      setTimeout(() => this.playTone(n, 0.25, 'triangle', 0.045), idx * 95);
    });
  }
}

export const soundEngine = new NexusSoundEngine();
