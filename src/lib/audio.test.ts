import { describe, expect, test, beforeEach, vi } from "vitest";
import { AudioEngine } from "./audio.js";

interface MockOscillator {
  type: OscillatorType;
  frequency: { value: number };
  connect: ReturnType<typeof vi.fn>;
  disconnect: ReturnType<typeof vi.fn>;
  start: ReturnType<typeof vi.fn>;
  stop: ReturnType<typeof vi.fn>;
}

interface MockGain {
  gain: {
    value: number;
    setValueAtTime: ReturnType<typeof vi.fn>;
    exponentialRampToValueAtTime: ReturnType<typeof vi.fn>;
  };
  connect: ReturnType<typeof vi.fn>;
  disconnect: ReturnType<typeof vi.fn>;
}

interface MockCtx {
  currentTime: number;
  destination: object;
  createGain: ReturnType<typeof vi.fn>;
  createOscillator: ReturnType<typeof vi.fn>;
  close: ReturnType<typeof vi.fn>;
}

function lastCtx(engine: AudioEngine): MockCtx {
  // Access the lazily-constructed AudioContext through the instance.
  // The mock in vitest.setup.ts replaces the global AudioContext constructor.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (engine as any).ctx as MockCtx;
}

function lastOscillator(ctx: MockCtx): MockOscillator {
  const results = ctx.createOscillator.mock.results;
  return results[results.length - 1]!.value as MockOscillator;
}

function lastGain(ctx: MockCtx): MockGain {
  const results = ctx.createGain.mock.results;
  return results[results.length - 1]!.value as MockGain;
}

function nthOscillator(ctx: MockCtx, n: number): MockOscillator {
  return ctx.createOscillator.mock.results[n]!.value as MockOscillator;
}

function nthGain(ctx: MockCtx, n: number): MockGain {
  return ctx.createGain.mock.results[n]!.value as MockGain;
}

describe("AudioEngine.playMelodicInterval", () => {
  let engine: AudioEngine;

  beforeEach(() => {
    engine = new AudioEngine();
    // Ensure ctx is initialized by triggering it
    engine.start(1, "sine");
    // Reset mock call history so playMelodicInterval calls are isolated
    const ctx = lastCtx(engine);
    ctx.createOscillator.mockClear();
    ctx.createGain.mockClear();
    engine.stop();
  });

  test("creates two oscillators with correct frequency and waveform", () => {
    engine.playMelodicInterval(220, 330, "square");
    const ctx = lastCtx(engine);
    const osc1 = nthOscillator(ctx, 0);
    const osc2 = nthOscillator(ctx, 1);
    expect(osc1.frequency.value).toBe(220);
    expect(osc1.type).toBe("square");
    expect(osc2.frequency.value).toBe(330);
    expect(osc2.type).toBe("square");
  });

  test("schedules attack/release ramps for note 1", () => {
    engine.playMelodicInterval(220, 330, "sine");
    const ctx = lastCtx(engine);
    const gain1 = nthGain(ctx, 0);
    expect(gain1.gain.setValueAtTime).toHaveBeenCalledWith(0.00001, 0);
    expect(gain1.gain.exponentialRampToValueAtTime).toHaveBeenCalledWith(
      0.25,
      0.02,
    );
    expect(gain1.gain.setValueAtTime).toHaveBeenCalledWith(0.25, 0.98);
    expect(gain1.gain.exponentialRampToValueAtTime).toHaveBeenCalledWith(
      0.00001,
      1.0,
    );
  });

  test("schedules attack/release ramps for note 2", () => {
    engine.playMelodicInterval(220, 330, "sine");
    const ctx = lastCtx(engine);
    const gain2 = nthGain(ctx, 1);
    expect(gain2.gain.setValueAtTime).toHaveBeenCalledWith(0.00001, 1.2);
    expect(gain2.gain.exponentialRampToValueAtTime).toHaveBeenCalledWith(
      0.25,
      expect.closeTo(1.22, 4),
    );
    expect(gain2.gain.setValueAtTime).toHaveBeenCalledWith(
      0.25,
      expect.closeTo(2.18, 4),
    );
    expect(gain2.gain.exponentialRampToValueAtTime).toHaveBeenCalledWith(
      0.00001,
      expect.closeTo(2.2, 4),
    );
  });

  test("starts oscillators at correct scheduled times", () => {
    engine.playMelodicInterval(220, 330, "sine");
    const ctx = lastCtx(engine);
    const osc1 = nthOscillator(ctx, 0);
    const osc2 = nthOscillator(ctx, 1);
    expect(osc1.start).toHaveBeenCalledWith(0);
    expect(osc1.stop).toHaveBeenCalledWith(expect.closeTo(1.005, 4));
    expect(osc2.start).toHaveBeenCalledWith(expect.closeTo(1.2, 4));
    expect(osc2.stop).toHaveBeenCalledWith(expect.closeTo(2.205, 4));
  });

  test("does not set isPlaying to true", () => {
    engine.playMelodicInterval(220, 330, "sine");
    expect(engine.isPlaying).toBe(false);
  });

  test("successive calls tear down previous batch (regression guard)", () => {
    engine.playMelodicInterval(220, 330, "sine");
    const ctx = lastCtx(engine);
    const osc1First = nthOscillator(ctx, 0);
    const osc2First = nthOscillator(ctx, 1);

    engine.playMelodicInterval(440, 660, "sine");

    expect(osc1First.disconnect).toHaveBeenCalled();
    expect(osc2First.disconnect).toHaveBeenCalled();
  });

  test("start() still works after playMelodicInterval()", () => {
    engine.playMelodicInterval(220, 330, "sine");
    engine.start(440, "sine");
    expect(engine.isPlaying).toBe(true);
    const ctx = lastCtx(engine);
    const lastOsc = lastOscillator(ctx);
    expect(lastOsc.frequency.value).toBe(440);
  });
});

describe("AudioEngine", () => {
  let engine: AudioEngine;

  beforeEach(() => {
    engine = new AudioEngine();
  });

  test("does not construct an AudioContext until start is called", () => {
    expect(lastCtx(engine)).toBeNull();
    expect(engine.isPlaying).toBe(false);
  });

  test("start creates and connects oscillator + gain to destination", () => {
    engine.start(440, "sine");
    const ctx = lastCtx(engine);
    const osc = lastOscillator(ctx);
    const gain = lastGain(ctx);

    expect(osc.type).toBe("sine");
    expect(osc.frequency.value).toBe(440);
    expect(osc.connect).toHaveBeenCalledWith(gain);
    expect(gain.connect).toHaveBeenCalledWith(ctx.destination);
    expect(osc.start).toHaveBeenCalledOnce();
    expect(engine.isPlaying).toBe(true);
  });

  test("start ramps gain up to avoid clicks", () => {
    engine.start(440, "square");
    const gain = lastGain(lastCtx(engine));
    expect(gain.gain.setValueAtTime).toHaveBeenCalledWith(0.00001, 0);
    expect(gain.gain.exponentialRampToValueAtTime).toHaveBeenCalledWith(
      0.25,
      0.02,
    );
  });

  test("start applies the requested waveform", () => {
    for (const wf of ["sine", "square", "sawtooth", "triangle"] as const) {
      engine.start(440, wf);
      const osc = lastOscillator(lastCtx(engine));
      expect(osc.type).toBe(wf);
    }
  });

  test("stop ramps gain down and stops oscillator after the ramp", () => {
    engine.start(440, "sine");
    const ctx = lastCtx(engine);
    const osc = lastOscillator(ctx);
    const gain = lastGain(ctx);

    engine.stop();

    expect(gain.gain.exponentialRampToValueAtTime).toHaveBeenLastCalledWith(
      0.00001,
      0.02,
    );
    expect(osc.stop).toHaveBeenCalledWith(0.025);
    expect(engine.isPlaying).toBe(false);
  });

  test("stop is a no-op when not playing", () => {
    expect(() => engine.stop()).not.toThrow();
    expect(engine.isPlaying).toBe(false);
  });

  test("successive starts disconnect and stop the previous oscillator (regression guard)", () => {
    // Regression: prior bug allowed overlapping oscillators when start() was called twice in a row
    // (e.g., waveform swap while held). Each new start() must tear down the previous nodes first.
    engine.start(440, "sine");
    const ctx = lastCtx(engine);
    const firstOsc = lastOscillator(ctx);
    const firstGain = lastGain(ctx);

    engine.start(880, "sawtooth");

    expect(firstGain.disconnect).toHaveBeenCalled();
    expect(firstOsc.stop).toHaveBeenCalled();
    expect(firstOsc.disconnect).toHaveBeenCalled();

    const secondOsc = lastOscillator(ctx);
    expect(secondOsc).not.toBe(firstOsc);
    expect(secondOsc.type).toBe("sawtooth");
    expect(secondOsc.frequency.value).toBe(880);
    expect(engine.isPlaying).toBe(true);
  });

  test("dispose closes the context and clears refs", () => {
    engine.start(440, "sine");
    const ctx = lastCtx(engine);

    engine.dispose();

    expect(ctx.close).toHaveBeenCalled();
    expect(lastCtx(engine)).toBeNull();
    expect(engine.isPlaying).toBe(false);
  });

  test("dispose is safe when never started", () => {
    expect(() => engine.dispose()).not.toThrow();
  });
});
