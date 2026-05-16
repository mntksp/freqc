import { isWithinRange, centsError } from './frequency.js';

export interface Round {
  actualHz: number;
  guessLowHz: number;
  guessHighHz: number;
  withinRange: boolean;
  abscentsCentsError: number;
}

export class SessionStats {
  private rounds: Round[] = [];

  get totalRounds(): number {
    return this.rounds.length;
  }

  get withinRangePct(): number {
    if (this.rounds.length === 0) return 0;
    const count = this.rounds.filter(r => r.withinRange).length;
    return Math.round((count / this.rounds.length) * 1000) / 10;
  }

  get avgAbsCentsError(): number {
    if (this.rounds.length === 0) return 0;
    const sum = this.rounds.reduce((acc, r) => acc + r.abscentsCentsError, 0);
    return Math.round(sum / this.rounds.length);
  }

  recordRound(actualHz: number, guessLowHz: number, guessHighHz: number): void {
    const withinRange = isWithinRange(actualHz, guessLowHz, guessHighHz);
    const guessCenterHz = Math.sqrt(guessLowHz * guessHighHz);
    const abscentsCentsError = Math.abs(centsError(guessCenterHz, actualHz));

    this.rounds.push({
      actualHz,
      guessLowHz,
      guessHighHz,
      withinRange,
      abscentsCentsError,
    });
  }

  reset(): void {
    this.rounds = [];
  }

  getRounds(): readonly Round[] {
    return this.rounds;
  }
}
