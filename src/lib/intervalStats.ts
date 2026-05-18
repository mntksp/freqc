import type { IntervalSemitone, IntervalDirection } from "./intervals.js";

export interface IntervalRound {
  rootHz: number;
  semitones: IntervalSemitone;
  direction: IntervalDirection;
  guessedSemitones: IntervalSemitone;
  correct: boolean;
}

export function computeIntervalRound(
  rootHz: number,
  semitones: IntervalSemitone,
  direction: IntervalDirection,
  guessedSemitones: IntervalSemitone,
): IntervalRound {
  return {
    rootHz,
    semitones,
    direction,
    guessedSemitones,
    correct: semitones === guessedSemitones,
  };
}

export function accuracyPct(rounds: readonly IntervalRound[]): number {
  if (rounds.length === 0) return 0;
  const correctCount = rounds.filter((r) => r.correct).length;
  return Math.round((correctCount / rounds.length) * 1000) / 10;
}

export function currentStreak(rounds: readonly IntervalRound[]): number {
  if (rounds.length === 0) return 0;

  let streak = 0;
  for (let i = rounds.length - 1; i >= 0; i--) {
    if (rounds[i]!.correct) {
      streak++;
    } else {
      break;
    }
  }
  return streak;
}
