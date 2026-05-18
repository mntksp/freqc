<script lang="ts">
  import { scale as scaleTransition } from "svelte/transition";
  import { elasticOut } from "svelte/easing";
  import { hzToSlider, sliderToHz, formatHz } from "../lib/frequency.js";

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
  let actualPct = $derived(
    actualHz !== null ? hzToSlider(actualHz) * 100 : null,
  );

  let activeThumb = $state<"low" | "high">("high");

  function handleTrackPointerDownCapture(e: PointerEvent) {
    if (disabled) return;
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const pct = ((e.clientX - rect.left) / rect.width) * 100;
    const distLow = Math.abs(pct - lowPct);
    const distHigh = Math.abs(pct - highPct);
    activeThumb = distLow <= distHigh ? "low" : "high";
  }

  function handleLowInput(e: Event) {
    const raw = Number((e.target as HTMLInputElement).value);
    if (!Number.isFinite(raw)) return;
    const clamped = Math.min(raw, highSlider - 1);
    onchange(sliderToHz(clamped / 1000), highHz);
  }

  function handleHighInput(e: Event) {
    const raw = Number((e.target as HTMLInputElement).value);
    if (!Number.isFinite(raw)) return;
    const clamped = Math.max(raw, lowSlider + 1);
    onchange(lowHz, sliderToHz(clamped / 1000));
  }
</script>

<div class="range-slider">
  <div
    class="track-container"
    data-active-thumb={activeThumb}
    onpointerdowncapture={handleTrackPointerDownCapture}
  >
    <!-- Octave gridlines -->
    {#each OCTAVE_MARKS as hz (hz)}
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
    padding: 1rem 0 2.5rem;
    position: relative;
  }

  .track-container {
    position: relative;
    height: 0.375rem;
    background: var(--track-bg);
    border-radius: 0.1875rem;
    margin: 1.5rem 0 0.5rem;
  }

  .gridline {
    position: absolute;
    top: -4px;
    bottom: -4px;
    width: 1px;
    background: var(--gridline-color);
    pointer-events: none;
  }

  .range-fill {
    position: absolute;
    top: 0;
    height: 100%;
    background: var(--accent-translucent);
    border-radius: 0.1875rem;
    pointer-events: none;
  }

  .actual-marker {
    position: absolute;
    top: -1.75rem;
    transform: translateX(-50%);
    display: flex;
    flex-direction: column;
    align-items: center;
    pointer-events: none;
    z-index: 5;
  }

  .actual-label {
    font-size: 0.6875rem;
    color: var(--actual-color);
    white-space: nowrap;
    margin-bottom: 0.125rem;
  }

  .actual-line {
    width: 2px;
    height: 2.125rem;
    background: var(--actual-color);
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
    z-index: 2;
  }

  .thumb-high {
    z-index: 3;
  }

  [data-active-thumb="low"] .thumb-low {
    z-index: 4;
  }

  [data-active-thumb="high"] .thumb-high {
    z-index: 4;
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
    width: 1.25rem;
    height: 1.25rem;
    border-radius: 50%;
    border: 2px solid;
    cursor: grab;
  }

  .thumb:active::-webkit-slider-thumb {
    cursor: grabbing;
  }

  .thumb-low::-webkit-slider-thumb {
    background: var(--low-thumb);
    border-color: var(--low-thumb);
    box-shadow: 0 0 0 3px rgba(124, 58, 237, 0.2);
  }

  .thumb-high::-webkit-slider-thumb {
    background: var(--high-thumb);
    border-color: var(--high-thumb);
    box-shadow: 0 0 0 3px rgba(14, 165, 233, 0.2);
  }

  /* Firefox */
  .thumb::-moz-range-thumb {
    pointer-events: all;
    width: 1.25rem;
    height: 1.25rem;
    border-radius: 50%;
    border: 2px solid;
    cursor: grab;
  }

  .thumb-low::-moz-range-thumb {
    background: var(--low-thumb);
    border-color: var(--low-thumb);
  }

  .thumb-high::-moz-range-thumb {
    background: var(--high-thumb);
    border-color: var(--high-thumb);
  }

  .thumb::-webkit-slider-runnable-track {
    background: transparent;
  }

  .thumb::-moz-range-track {
    background: transparent;
  }

  .labels {
    position: relative;
    height: 1.25rem;
    margin-top: 0.5rem;
  }

  .label {
    position: absolute;
    transform: translateX(-50%);
    font-size: 0.6875rem;
    color: var(--label-color);
    white-space: nowrap;
  }

  .label-low {
    color: var(--low-thumb-label);
  }

  .label-high {
    color: var(--high-thumb-label);
  }
</style>
