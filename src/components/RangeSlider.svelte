<script lang="ts">
  import { scale as scaleTransition } from 'svelte/transition';
  import { elasticOut } from 'svelte/easing';
  import { hzToSlider, sliderToHz, formatHz } from '../lib/frequency.js';

  let {
    lowHz,
    highHz,
    actualHz = null,
    onchange,
    disabled = false,
  }: {
    lowHz: number;
    highHz: number;
    actualHz: number | null;
    onchange: (low: number, high: number) => void;
    disabled?: boolean;
  } = $props();

  const OCTAVE_MARKS = [30, 60, 120, 240, 480, 960, 1920, 3840, 7680, 15360];

  let lowSlider = $derived(Math.round(hzToSlider(lowHz) * 1000));
  let highSlider = $derived(Math.round(hzToSlider(highHz) * 1000));

  let lowPct = $derived(hzToSlider(lowHz) * 100);
  let highPct = $derived(hzToSlider(highHz) * 100);
  let actualPct = $derived(actualHz !== null ? hzToSlider(actualHz) * 100 : null);

  let activeThumb = $state<'low' | 'high'>('high');

  function handleTrackPointerDownCapture(e: PointerEvent) {
    if (disabled) return;
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const pct = ((e.clientX - rect.left) / rect.width) * 100;
    const distLow = Math.abs(pct - lowPct);
    const distHigh = Math.abs(pct - highPct);
    activeThumb = distLow <= distHigh ? 'low' : 'high';
  }

  function handleLowInput(e: Event) {
    const raw = Number((e.target as HTMLInputElement).value);
    const newLow = sliderToHz(raw / 1000);
    const curHigh = highHz;
    const newLowClamped = newLow < curHigh - sliderToHz(1 / 1000) ? newLow : curHigh - sliderToHz(1 / 1000);
    onchange(newLowClamped, curHigh);
  }

  function handleHighInput(e: Event) {
    const raw = Number((e.target as HTMLInputElement).value);
    const newHigh = sliderToHz(raw / 1000);
    const curLow = lowHz;
    const newHighClamped = newHigh > curLow + sliderToHz(1 / 1000) ? newHigh : curLow + sliderToHz(1 / 1000);
    onchange(curLow, newHighClamped);
  }
</script>

<div class="range-slider">
  <div class="track-container" onpointerdowncapture={handleTrackPointerDownCapture}>
    <!-- Octave gridlines -->
    {#each OCTAVE_MARKS as hz}
      {@const pct = hzToSlider(hz) * 100}
      {#if pct >= 0 && pct <= 100}
        <div class="gridline" style="left: {pct}%"></div>
      {/if}
    {/each}

    <!-- Selected range highlight -->
    <div
      class="range-fill"
      style="left: {lowPct}%; width: {highPct - lowPct}%"
    ></div>

    <!-- Actual frequency marker -->
    {#if actualHz !== null && actualPct !== null}
      <div
        class="actual-marker"
        style="left: {actualPct}%"
        transition:scaleTransition={{ duration: 400, easing: elasticOut }}
      >
        <span class="actual-label">{formatHz(actualHz)}</span>
        <div class="actual-line"></div>
      </div>
    {/if}

    <!-- Low thumb input -->
    <input
      type="range"
      class="thumb thumb-low"
      style="z-index: {activeThumb === 'low' ? 4 : 2}"
      min="0"
      max="1000"
      step="1"
      value={lowSlider}
      aria-label="Lower bound frequency"
      aria-valuetext={formatHz(lowHz)}
      {disabled}
      oninput={handleLowInput}
    />

    <!-- High thumb input -->
    <input
      type="range"
      class="thumb thumb-high"
      style="z-index: {activeThumb === 'high' ? 4 : 3}"
      min="0"
      max="1000"
      step="1"
      value={highSlider}
      aria-label="Upper bound frequency"
      aria-valuetext={formatHz(highHz)}
      {disabled}
      oninput={handleHighInput}
    />
  </div>

  <!-- Labels -->
  <div class="labels">
    <div class="label label-low" style="left: {lowPct}%">
      {formatHz(lowHz)}
    </div>
    <div class="label label-high" style="left: {highPct}%">
      {formatHz(highHz)}
    </div>
  </div>
</div>

<style>
  .range-slider {
    width: 100%;
    padding: 16px 0 40px;
    position: relative;
  }

  .track-container {
    position: relative;
    height: 6px;
    background: var(--track-bg, #2a2a3e);
    border-radius: 3px;
    margin: 24px 0 8px;
  }

  .gridline {
    position: absolute;
    top: -4px;
    bottom: -4px;
    width: 1px;
    background: var(--gridline-color, rgba(255, 255, 255, 0.1));
    pointer-events: none;
  }

  .range-fill {
    position: absolute;
    top: 0;
    height: 100%;
    background: var(--accent-translucent, rgba(124, 58, 237, 0.35));
    border-radius: 3px;
    pointer-events: none;
  }

  .actual-marker {
    position: absolute;
    top: -28px;
    transform: translateX(-50%);
    display: flex;
    flex-direction: column;
    align-items: center;
    pointer-events: none;
    z-index: 5;
  }

  .actual-label {
    font-size: 11px;
    color: var(--actual-color, #f59e0b);
    white-space: nowrap;
    margin-bottom: 2px;
  }

  .actual-line {
    width: 2px;
    height: 34px;
    background: var(--actual-color, #f59e0b);
    border-radius: 1px;
  }

  .thumb {
    position: absolute;
    top: 50%;
    left: 0;
    width: 100%;
    height: 100%;
    transform: translateY(-50%);
    -webkit-appearance: none;
    appearance: none;
    background: transparent;
    outline: none;
    cursor: pointer;
    margin: 0;
    pointer-events: none;
  }

  .thumb:disabled {
    cursor: not-allowed;
    opacity: 0.5;
  }

  /* Enable pointer events only on the thumb */
  .thumb::-webkit-slider-thumb {
    pointer-events: all;
    -webkit-appearance: none;
    appearance: none;
    width: 20px;
    height: 20px;
    border-radius: 50%;
    border: 2px solid;
    cursor: grab;
  }

  .thumb:active::-webkit-slider-thumb {
    cursor: grabbing;
  }

  .thumb-low::-webkit-slider-thumb {
    background: var(--low-thumb, #7c3aed);
    border-color: var(--low-thumb, #7c3aed);
    box-shadow: 0 0 0 3px rgba(124, 58, 237, 0.2);
  }

  .thumb-high::-webkit-slider-thumb {
    background: var(--high-thumb, #0ea5e9);
    border-color: var(--high-thumb, #0ea5e9);
    box-shadow: 0 0 0 3px rgba(14, 165, 233, 0.2);
  }

  /* Firefox */
  .thumb::-moz-range-thumb {
    pointer-events: all;
    width: 20px;
    height: 20px;
    border-radius: 50%;
    border: 2px solid;
    cursor: grab;
  }

  .thumb-low::-moz-range-thumb {
    background: var(--low-thumb, #7c3aed);
    border-color: var(--low-thumb, #7c3aed);
  }

  .thumb-high::-moz-range-thumb {
    background: var(--high-thumb, #0ea5e9);
    border-color: var(--high-thumb, #0ea5e9);
  }

  .thumb::-webkit-slider-runnable-track {
    background: transparent;
  }

  .thumb::-moz-range-track {
    background: transparent;
  }

  .labels {
    position: relative;
    height: 20px;
    margin-top: 8px;
  }

  .label {
    position: absolute;
    transform: translateX(-50%);
    font-size: 11px;
    color: var(--label-color, rgba(255, 255, 255, 0.6));
    white-space: nowrap;
  }

  .label-low {
    color: var(--low-thumb-label, #c4b5fd);
  }

  .label-high {
    color: var(--high-thumb-label, #7dd3fc);
  }
</style>
