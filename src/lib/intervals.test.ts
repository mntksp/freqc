import { describe, expect, test, vi, afterEach } from "vitest";
import {
  INTERVAL_SEMITONES,
  INTERVALS,
  intervalForSemitones,
  INTERVAL_ROOT_MIN_HZ,
  INTERVAL_ROOT_MAX_HZ,
  randomRootHz,
  randomDirection,
  randomIntervalSemitones,
  secondNoteHz,
} from "./intervals.js";

describe("INTERVALS", () => {
  test("has exactly 12 intervals", () => {
    expect(INTERVALS.length).toBe(12);
  });

  test("starts with min2 and ends with Oct", () => {
    expect(INTERVALS[0].shortName).toBe("min2");
    expect(INTERVALS[11].shortName).toBe("Oct");
  });

  test("all shortNames are unique", () => {
    const shortNames = INTERVALS.map((i) => i.shortName);
    const unique = new Set(shortNames);
    expect(unique.size).toBe(12);
  });
});

describe("intervalForSemitones", () => {
  test("returns min2 for 1 semitone", () => {
    expect(intervalForSemitones(1).shortName).toBe("min2");
  });

  test("returns perf5 for 7 semitones", () => {
    expect(intervalForSemitones(7).shortName).toBe("perf5");
  });

  test("returns Oct for 12 semitones", () => {
    expect(intervalForSemitones(12).shortName).toBe("Oct");
  });
});

describe("secondNoteHz", () => {
  test("ascending octave: 220 Hz + 12 semitones = ~440 Hz", () => {
    expect(secondNoteHz(220, 12, "ascending")).toBeCloseTo(440, 6);
  });

  test("descending octave: 440 Hz - 12 semitones = ~220 Hz", () => {
    expect(secondNoteHz(440, 12, "descending")).toBeCloseTo(220, 6);
  });

  test("ascending perfect 5th: 220 Hz + 7 semitones", () => {
    const expected = 220 * Math.pow(2, 7 / 12);
    expect(secondNoteHz(220, 7, "ascending")).toBeCloseTo(expected, 6);
  });
});

describe("randomRootHz", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  test("returns INTERVAL_ROOT_MIN_HZ when Math.random is 0", () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    expect(randomRootHz()).toBe(INTERVAL_ROOT_MIN_HZ);
  });

  test("returns INTERVAL_ROOT_MAX_HZ when Math.random is 1", () => {
    vi.spyOn(Math, "random").mockReturnValue(1);
    expect(randomRootHz()).toBeCloseTo(INTERVAL_ROOT_MAX_HZ, 1);
  });
});

describe("randomDirection", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  test("returns ascending when Math.random is < 0.5", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.3);
    expect(randomDirection()).toBe("ascending");
  });

  test("returns descending when Math.random is >= 0.5", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.7);
    expect(randomDirection()).toBe("descending");
  });
});

describe("randomIntervalSemitones", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  test("returns 1 semitone when Math.random is 0", () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    expect(randomIntervalSemitones()).toBe(1);
  });

  test("returns 12 semitones when Math.random approaches 1", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.9999);
    expect(randomIntervalSemitones()).toBe(12);
  });
});
