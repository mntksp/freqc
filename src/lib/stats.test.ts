import { describe, expect, test } from "vitest";
import {
  computeRound,
  withinRangePct,
  avgAbsCentsError,
  type Round,
} from "./stats.js";

describe("computeRound", () => {
  test("records a hit when actual is inside the guess range", () => {
    const round = computeRound(200, 100, 400);
    expect(round.withinRange).toBe(true);
  });

  test("records a miss when actual is outside the guess range", () => {
    const round = computeRound(50, 100, 400);
    expect(round.withinRange).toBe(false);
  });

  test("uses the geometric mean of the guess range for cents error", () => {
    // Geometric mean of (100, 400) = 200, so cents error to actual=200 is 0.
    const round = computeRound(200, 100, 400);
    expect(round.absCentsError).toBeCloseTo(0, 6);
  });

  test("cents error reflects octave distance from the geometric center", () => {
    // Center is geometric mean of (200, 800) = 400. Actual = 200 → -1200 cents → abs 1200.
    const round = computeRound(200, 200, 800);
    expect(round.absCentsError).toBe(1200);
  });

  test("returns correct round metadata", () => {
    const round = computeRound(200, 100, 400);
    expect(round).toMatchObject({
      actualHz: 200,
      guessLowHz: 100,
      guessHighHz: 400,
      withinRange: true,
    });
    expect(round.absCentsError).toBeCloseTo(0, 6);
  });
});

describe("withinRangePct", () => {
  test("empty returns 0", () => {
    expect(withinRangePct([])).toBe(0);
  });

  test("all hits returns 100", () => {
    const rounds: Round[] = [
      computeRound(200, 100, 400),
      computeRound(200, 100, 400),
    ];
    expect(withinRangePct(rounds)).toBe(100);
  });

  test("all misses returns 0", () => {
    const rounds: Round[] = [computeRound(50, 100, 400)];
    expect(withinRangePct(rounds)).toBe(0);
  });

  test("computes from mixed rounds", () => {
    const rounds: Round[] = [
      computeRound(200, 100, 400), // hit
      computeRound(200, 100, 400), // hit
      computeRound(50, 100, 400), // miss
      computeRound(800, 100, 400), // miss
    ];
    expect(withinRangePct(rounds)).toBe(50);
  });
});

describe("avgAbsCentsError", () => {
  test("empty returns 0", () => {
    expect(avgAbsCentsError([])).toBe(0);
  });

  test("single round with 0 error", () => {
    const rounds: Round[] = [computeRound(200, 100, 400)];
    expect(avgAbsCentsError(rounds)).toBe(0);
  });

  test("single round with 1200 cents error", () => {
    const rounds: Round[] = [computeRound(200, 200, 800)];
    expect(avgAbsCentsError(rounds)).toBe(1200);
  });

  test("averages across rounds", () => {
    const rounds: Round[] = [
      computeRound(200, 100, 400), // 0 cents
      computeRound(200, 200, 800), // 1200 cents
    ];
    expect(avgAbsCentsError(rounds)).toBe(600);
  });
});
