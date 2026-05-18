import { isWithinRange, centsError } from "./frequency.js";

export interface Round {
  actualHz: number;
  guessLowHz: number;
  guessHighHz: number;
  withinRange: boolean;
  absCentsError: number;
}

export function computeRound(
  actualHz: number,
  guessLowHz: number,
  guessHighHz: number,
): Round {
  const withinRange = isWithinRange(actualHz, guessLowHz, guessHighHz);
  const guessCenterHz = Math.sqrt(guessLowHz * guessHighHz);
  const absCentsError = Math.abs(centsError(guessCenterHz, actualHz));
  return { actualHz, guessLowHz, guessHighHz, withinRange, absCentsError };
}

export function withinRangePct(rounds: readonly Round[]): number {
  if (rounds.length === 0) return 0;
  const count = rounds.filter((r) => r.withinRange).length;
  return Math.round((count / rounds.length) * 1000) / 10;
}

export function avgAbsCentsError(rounds: readonly Round[]): number {
  if (rounds.length === 0) return 0;
  const sum = rounds.reduce((acc, r) => acc + r.absCentsError, 0);
  return Math.round(sum / rounds.length);
}
