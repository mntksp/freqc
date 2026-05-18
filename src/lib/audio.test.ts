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
