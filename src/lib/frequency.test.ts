import { describe, expect, test, vi, afterEach } from "vitest";
import {
  MIN_HZ,
  MAX_HZ,
  sliderToHz,
  hzToSlider,
  randomFrequency,
  centsError,
  isWithinRange,
  formatHz,
} from "./frequency.js";

describe("sliderToHz", () => {
  test("maps 0 to MIN_HZ", () => {
    expect(sliderToHz(0)).toBe(MIN_HZ);
  });

  test("maps 1 to MAX_HZ", () => {
    expect(sliderToHz(1)).toBe(MAX_HZ);
  });

  test("maps 0.5 to geometric midpoint", () => {
    expect(sliderToHz(0.5)).toBeCloseTo(Math.sqrt(MIN_HZ * MAX_HZ), 6);
  });
});

describe("hzToSlider", () => {
  test("round-trips through sliderToHz", () => {
    for (const s of [0, 0.1, 0.25, 0.5, 0.75, 0.9, 1]) {
      expect(hzToSlider(sliderToHz(s))).toBeCloseTo(s, 10);
    }
  });
});

describe("centsError", () => {
  test("returns 0 for identical frequencies", () => {
    expect(centsError(440, 440)).toBe(0);
  });

  test("returns +1200 for one octave above", () => {
    expect(centsError(880, 440)).toBeCloseTo(1200, 6);
  });

  test("returns -1200 for one octave below", () => {
    expect(centsError(220, 440)).toBeCloseTo(-1200, 6);
  });
});

describe("isWithinRange", () => {
  test("returns true when inside the range", () => {
    expect(isWithinRange(440, 100, 1000)).toBe(true);
  });

  test("is inclusive at the lower bound", () => {
    expect(isWithinRange(100, 100, 1000)).toBe(true);
  });

  test("is inclusive at the upper bound", () => {
    expect(isWithinRange(1000, 100, 1000)).toBe(true);
  });

  test("returns false when below the range", () => {
    expect(isWithinRange(99, 100, 1000)).toBe(false);
  });

  test("returns false when above the range", () => {
    expect(isWithinRange(1001, 100, 1000)).toBe(false);
  });
});

describe("randomFrequency", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  test("returns MIN_HZ when Math.random is 0", () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    expect(randomFrequency()).toBe(MIN_HZ);
  });

  test("approaches MAX_HZ when Math.random is near 1", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.9999999999);
    expect(randomFrequency()).toBeCloseTo(MAX_HZ, 1);
  });

  test("returns geometric midpoint when Math.random is 0.5", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    expect(randomFrequency()).toBeCloseTo(Math.sqrt(MIN_HZ * MAX_HZ), 6);
  });
});

describe("formatHz", () => {
  test("rounds and labels under 1000 with Hz", () => {
    expect(formatHz(123.4)).toBe("123 Hz");
    expect(formatHz(30)).toBe("30 Hz");
    expect(formatHz(999.4)).toBe("999 Hz");
  });

  test("formats 1000+ as kHz with one decimal", () => {
    expect(formatHz(1200)).toBe("1.2 kHz");
    expect(formatHz(15500)).toBe("15.5 kHz");
  });

  test("strips trailing .0 for integer kHz values", () => {
    expect(formatHz(2000)).toBe("2 kHz");
    expect(formatHz(10000)).toBe("10 kHz");
  });
});
