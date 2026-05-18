export const WAVEFORMS = ["sine", "square", "sawtooth", "triangle"] as const;
export type Waveform = (typeof WAVEFORMS)[number];

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private oscillator: OscillatorNode | null = null;
  private gainNode: GainNode | null = null;
  private _isPlaying = false;
  private melodicNodes: Array<{ osc: OscillatorNode; gain: GainNode }> = [];

  get isPlaying(): boolean {
    return this._isPlaying;
  }

  start(freq: number, waveform: Waveform): void {
    if (!this.ctx) this.ctx = new AudioContext();

    // Abandon any existing oscillator (covers both playing and fading-out states)
    if (this.gainNode) {
      this.gainNode.disconnect();
      this.gainNode = null;
    }
    if (this.oscillator) {
      try {
        this.oscillator.stop();
      } catch {
        // oscillator may already be stopped; ignore the error
      }
      this.oscillator.disconnect();
      this.oscillator = null;
    }

    const ctx = this.ctx;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.00001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + 0.02);
    gain.connect(ctx.destination);

    const osc = ctx.createOscillator();
    osc.type = waveform;
    osc.frequency.value = freq;
    osc.connect(gain);
    osc.start();

    this.oscillator = osc;
    this.gainNode = gain;
    this._isPlaying = true;
  }

  playMelodicInterval(hz1: number, hz2: number, waveform: Waveform): void {
    if (!this.ctx) this.ctx = new AudioContext();

    // Tear down any previous melodic batch
    for (const { osc, gain } of this.melodicNodes) {
      gain.disconnect();
      osc.disconnect();
      try {
        osc.stop();
      } catch {
        // may already be stopped
      }
    }
    this.melodicNodes = [];

    const ctx = this.ctx;
    const t0 = ctx.currentTime;

    const noteDurationSec = 1.0;
    const gapSec = 0.2;
    const rampSec = 0.02;
    const peakGain = 0.25;

    const scheduleNote = (hz: number, startTime: number) => {
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.00001, startTime);
      gain.gain.exponentialRampToValueAtTime(peakGain, startTime + rampSec);
      gain.gain.setValueAtTime(peakGain, startTime + noteDurationSec - rampSec);
      gain.gain.exponentialRampToValueAtTime(
        0.00001,
        startTime + noteDurationSec,
      );
      gain.connect(ctx.destination);

      const osc = ctx.createOscillator();
      osc.type = waveform;
      osc.frequency.value = hz;
      osc.connect(gain);
      osc.start(startTime);
      osc.stop(startTime + noteDurationSec + 0.005);

      this.melodicNodes.push({ osc, gain });
    };

    scheduleNote(hz1, t0);
    scheduleNote(hz2, t0 + noteDurationSec + gapSec);
  }

  stop(): void {
    if (!this._isPlaying || !this.oscillator || !this.gainNode || !this.ctx)
      return;

    const ctx = this.ctx;
    const gain = this.gainNode;
    const osc = this.oscillator;

    this._isPlaying = false;
    this.oscillator = null;
    this.gainNode = null;

    gain.gain.setValueAtTime(gain.gain.value, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.00001, ctx.currentTime + 0.02);
    osc.stop(ctx.currentTime + 0.025);
  }

  dispose(): void {
    if (this._isPlaying) {
      this.stop();
    }
    for (const { osc, gain } of this.melodicNodes) {
      gain.disconnect();
      osc.disconnect();
      try {
        osc.stop();
      } catch {
        // may already be stopped
      }
    }
    this.melodicNodes = [];
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
