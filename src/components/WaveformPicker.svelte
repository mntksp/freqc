<script lang="ts">
  import { WAVEFORMS, type Waveform } from "../lib/audio.js";

  let {
    value,
    onchange,
    disabled = false,
  }: {
    value: Waveform;
    onchange: (w: Waveform) => void;
    disabled?: boolean;
  } = $props();

  const LABELS: Record<Waveform, string> = {
    sine: "Sine",
    square: "Square",
    sawtooth: "Saw",
    triangle: "Triangle",
  };

  const PATHS: Record<Waveform, string> = {
    sine: "M0 10 Q5 0 10 10 Q15 20 20 10 Q25 0 30 10 Q35 20 40 10",
    square: "M0 16 L0 4 L10 4 L10 16 L20 16 L20 4 L30 4 L30 16 L40 16",
    sawtooth: "M0 16 L10 4 L10 16 L20 4 L20 16 L30 4 L30 16 L40 4",
    triangle: "M0 16 L10 4 L20 16 L30 4 L40 16",
  };
</script>

<div class="waveform-picker" role="group" aria-label="Waveform">
  {#each WAVEFORMS as waveform (waveform)}
    <button
      class="option"
      class:active={value === waveform}
      {disabled}
      onclick={() => onchange(waveform)}
      aria-pressed={value === waveform}
      title={LABELS[waveform]}
    >
      <svg viewBox="0 0 40 20" width="40" height="20" aria-hidden="true">
        <path
          d={PATHS[waveform]}
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
      <span class="label">{LABELS[waveform]}</span>
    </button>
  {/each}
</div>

<style>
  .waveform-picker {
    display: flex;
    border-radius: 999px;
    background: var(--picker-bg);
    border: 1px solid var(--picker-border);
    padding: 3px;
    gap: 2px;
  }

  .option {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
    padding: 0.375rem 0.625rem;
    border-radius: 999px;
    border: none;
    background: transparent;
    color: var(--picker-inactive);
    cursor: pointer;
    transition:
      background 0.2s,
      color 0.2s;
    font-size: 0.625rem;
  }

  .option:disabled {
    cursor: not-allowed;
    opacity: 0.5;
  }

  .option:hover:not(:disabled):not(.active) {
    background: var(--picker-hover);
    color: var(--picker-hover-text);
  }

  .option.active {
    background: var(--accent);
    color: #fff;
  }

  .label {
    font-family: inherit;
    font-size: 0.625rem;
    line-height: 1;
  }
</style>
