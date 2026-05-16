export type Waveform = 'sine' | 'square' | 'sawtooth' | 'triangle';

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private oscillator: OscillatorNode | null = null;
  private gainNode: GainNode | null = null;
  private _isPlaying = false;

  get isPlaying(): boolean {
    return this._isPlaying;
  }

  start(freq: number, waveform: Waveform): void {
    if (this._isPlaying) {
      this.stop();
    }

    if (!this.ctx) {
      this.ctx = new AudioContext();
    }

    const ctx = this.ctx;
    const gainNode = ctx.createGain();
    gainNode.gain.setValueAtTime(0.00001, ctx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + 0.02);

    const oscillator = ctx.createOscillator();
    oscillator.type = waveform;
    oscillator.frequency.setValueAtTime(freq, ctx.currentTime);

    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);
    oscillator.start();

    this.oscillator = oscillator;
    this.gainNode = gainNode;
    this._isPlaying = true;
  }

  stop(): void {
    if (!this._isPlaying || !this.ctx || !this.gainNode || !this.oscillator) {
      return;
    }

    const ctx = this.ctx;
    const gainNode = this.gainNode;
    const oscillator = this.oscillator;

    gainNode.gain.setValueAtTime(gainNode.gain.value, ctx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.00001, ctx.currentTime + 0.02);
    oscillator.stop(ctx.currentTime + 0.025);

    this._isPlaying = false;
    this.oscillator = null;
    this.gainNode = null;
  }

  dispose(): void {
    if (this._isPlaying) {
      this.stop();
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
