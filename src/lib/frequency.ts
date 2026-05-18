export const MIN_HZ = 30;
export const MAX_HZ = 20000;

export function sliderToHz(s: number): number {
  return MIN_HZ * (MAX_HZ / MIN_HZ) ** s;
}

export function hzToSlider(hz: number): number {
  return Math.log(hz / MIN_HZ) / Math.log(MAX_HZ / MIN_HZ);
}

export function randomFrequency(): number {
  return sliderToHz(Math.random());
}

export function centsError(guessCenterHz: number, actualHz: number): number {
  return 1200 * Math.log2(guessCenterHz / actualHz);
}

export function isWithinRange(
  actualHz: number,
  lowHz: number,
  highHz: number,
): boolean {
  return actualHz >= lowHz && actualHz <= highHz;
}

export function formatHz(hz: number): string {
  if (hz < 1000) {
    return `${Math.round(hz)} Hz`;
  }
  const khz = hz / 1000;
  const formatted = khz.toFixed(1).replace(/\.0$/, "");
  return `${formatted} kHz`;
}
