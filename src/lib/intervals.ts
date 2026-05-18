export const INTERVAL_SEMITONES = [
  1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12,
] as const;
export type IntervalSemitone = (typeof INTERVAL_SEMITONES)[number];
export type IntervalDirection = "ascending" | "descending";

export interface IntervalSpec {
  semitones: IntervalSemitone;
  shortName: string;
  longName: string;
}

export const INTERVALS: readonly IntervalSpec[] = [
  { semitones: 1, shortName: "min2", longName: "minor 2nd" },
  { semitones: 2, shortName: "maj2", longName: "major 2nd" },
  { semitones: 3, shortName: "min3", longName: "minor 3rd" },
  { semitones: 4, shortName: "maj3", longName: "major 3rd" },
  { semitones: 5, shortName: "perf4", longName: "perfect 4th" },
  { semitones: 6, shortName: "Tri", longName: "tritone" },
  { semitones: 7, shortName: "perf5", longName: "perfect 5th" },
  { semitones: 8, shortName: "min6", longName: "minor 6th" },
  { semitones: 9, shortName: "maj6", longName: "major 6th" },
  { semitones: 10, shortName: "min7", longName: "minor 7th" },
  { semitones: 11, shortName: "maj7", longName: "major 7th" },
  { semitones: 12, shortName: "Oct", longName: "octave" },
];

export function intervalForSemitones(n: IntervalSemitone): IntervalSpec {
  const interval = INTERVALS.find((i) => i.semitones === n);
  if (!interval) {
    throw new Error(`Invalid semitone count: ${n}`);
  }
  return interval;
}

export const INTERVAL_ROOT_MIN_HZ = 100;
export const INTERVAL_ROOT_MAX_HZ = 2000;

export function randomRootHz(): number {
  return (
    INTERVAL_ROOT_MIN_HZ *
    Math.pow(INTERVAL_ROOT_MAX_HZ / INTERVAL_ROOT_MIN_HZ, Math.random())
  );
}

export function randomDirection(): IntervalDirection {
  return Math.random() < 0.5 ? "ascending" : "descending";
}

export function randomIntervalSemitones(): IntervalSemitone {
  return INTERVAL_SEMITONES[
    Math.floor(Math.random() * INTERVAL_SEMITONES.length)
  ]!;
}

export function secondNoteHz(
  rootHz: number,
  semitones: IntervalSemitone,
  direction: IntervalDirection,
): number {
  const factor = direction === "ascending" ? semitones / 12 : -semitones / 12;
  return rootHz * Math.pow(2, factor);
}
