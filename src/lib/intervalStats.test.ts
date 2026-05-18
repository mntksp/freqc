import { describe, expect, test } from "vitest";
import {
  computeIntervalRound,
  accuracyPct,
  currentStreak,
} from "./intervalStats.js";

describe("computeIntervalRound", () => {
  test("marks as correct when guess matches target", () => {
    const result = computeIntervalRound(220, 7, "ascending", 7);
    expect(result.correct).toBe(true);
    expect(result.semitones).toBe(7);
    expect(result.guessedSemitones).toBe(7);
    expect(result.rootHz).toBe(220);
    expect(result.direction).toBe("ascending");
  });

  test("marks as incorrect when guess does not match target", () => {
    const result = computeIntervalRound(220, 7, "ascending", 5);
    expect(result.correct).toBe(false);
    expect(result.semitones).toBe(7);
    expect(result.guessedSemitones).toBe(5);
  });
});

describe("accuracyPct", () => {
  test("returns 0 for empty rounds", () => {
    expect(accuracyPct([])).toBe(0);
  });

  test("returns 100 for all correct", () => {
    const rounds = [
      computeIntervalRound(220, 7, "ascending", 7),
      computeIntervalRound(220, 5, "ascending", 5),
      computeIntervalRound(220, 3, "ascending", 3),
    ];
    expect(accuracyPct(rounds)).toBe(100);
  });

  test("returns 0 for all wrong", () => {
    const rounds = [
      computeIntervalRound(220, 7, "ascending", 5),
      computeIntervalRound(220, 5, "ascending", 3),
      computeIntervalRound(220, 3, "ascending", 1),
    ];
    expect(accuracyPct(rounds)).toBe(0);
  });

  test("returns 33.3 for 1 correct out of 3", () => {
    const rounds = [
      computeIntervalRound(220, 7, "ascending", 7),
      computeIntervalRound(220, 5, "ascending", 3),
      computeIntervalRound(220, 3, "ascending", 1),
    ];
    expect(accuracyPct(rounds)).toBe(33.3);
  });
});

describe("currentStreak", () => {
  test("returns 0 for empty rounds", () => {
    expect(currentStreak([])).toBe(0);
  });

  test("returns 0 when last round is incorrect", () => {
    const rounds = [
      computeIntervalRound(220, 7, "ascending", 7),
      computeIntervalRound(220, 5, "ascending", 3),
    ];
    expect(currentStreak(rounds)).toBe(0);
  });

  test("counts consecutive correct rounds from the end", () => {
    const rounds = [
      computeIntervalRound(220, 7, "ascending", 7),
      computeIntervalRound(220, 5, "ascending", 5),
      computeIntervalRound(220, 3, "ascending", 3),
    ];
    expect(currentStreak(rounds)).toBe(3);
  });

  test("breaks on first incorrect from the end", () => {
    const rounds = [
      computeIntervalRound(220, 7, "ascending", 7),
      computeIntervalRound(220, 5, "ascending", 3),
      computeIntervalRound(220, 3, "ascending", 3),
      computeIntervalRound(220, 2, "ascending", 2),
    ];
    expect(currentStreak(rounds)).toBe(2);
  });

  test("returns 0 when all rounds are incorrect", () => {
    const rounds = [
      computeIntervalRound(220, 7, "ascending", 5),
      computeIntervalRound(220, 5, "ascending", 3),
      computeIntervalRound(220, 3, "ascending", 1),
    ];
    expect(currentStreak(rounds)).toBe(0);
  });
});
