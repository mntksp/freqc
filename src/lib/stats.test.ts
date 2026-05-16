import { describe, expect, test, beforeEach } from 'vitest';
import { SessionStats } from './stats';

describe('SessionStats', () => {
  let stats: SessionStats;

  beforeEach(() => {
    stats = new SessionStats();
  });

  test('starts empty', () => {
    expect(stats.totalRounds).toBe(0);
    expect(stats.withinRangePct).toBe(0);
    expect(stats.avgAbsCentsError).toBe(0);
    expect(stats.getRounds()).toEqual([]);
  });

  test('records a hit when actual is inside the guess range', () => {
    stats.recordRound(200, 100, 400);
    expect(stats.totalRounds).toBe(1);
    expect(stats.withinRangePct).toBe(100);
  });

  test('records a miss when actual is outside the guess range', () => {
    stats.recordRound(50, 100, 400);
    expect(stats.totalRounds).toBe(1);
    expect(stats.withinRangePct).toBe(0);
  });

  test('uses the geometric mean of the guess range for cents error', () => {
    // Geometric mean of (100, 400) = 200, so cents error to actual=200 is 0.
    stats.recordRound(200, 100, 400);
    expect(stats.avgAbsCentsError).toBe(0);
  });

  test('cents error reflects octave distance from the geometric center', () => {
    // Center is geometric mean of (200, 800) = 400. Actual = 200 → -1200 cents → abs 1200.
    stats.recordRound(200, 200, 800);
    expect(stats.avgAbsCentsError).toBe(1200);
  });

  test('within-range percent computes from mixed rounds', () => {
    stats.recordRound(200, 100, 400); // hit
    stats.recordRound(200, 100, 400); // hit
    stats.recordRound(50, 100, 400); // miss
    stats.recordRound(800, 100, 400); // miss
    expect(stats.withinRangePct).toBe(50);
  });

  test('avgAbsCentsError averages across rounds', () => {
    stats.recordRound(200, 100, 400); // 0 cents
    stats.recordRound(200, 200, 800); // 1200 cents
    expect(stats.avgAbsCentsError).toBe(600);
  });

  test('reset clears all rounds', () => {
    stats.recordRound(200, 100, 400);
    stats.recordRound(200, 200, 800);
    stats.reset();
    expect(stats.totalRounds).toBe(0);
    expect(stats.withinRangePct).toBe(0);
    expect(stats.avgAbsCentsError).toBe(0);
    expect(stats.getRounds()).toEqual([]);
  });

  test('getRounds returns recorded round metadata', () => {
    stats.recordRound(200, 100, 400);
    const rounds = stats.getRounds();
    expect(rounds).toHaveLength(1);
    expect(rounds[0]).toMatchObject({
      actualHz: 200,
      guessLowHz: 100,
      guessHighHz: 400,
      withinRange: true,
    });
    expect(rounds[0].absCentsError).toBeCloseTo(0, 6);
  });
});
