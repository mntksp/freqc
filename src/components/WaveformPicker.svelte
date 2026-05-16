<script lang="ts">
  import type { Waveform } from '../lib/audio.js';

  let {
    value,
    onchange,
    disabled = false,
  }: {
    value: Waveform;
    onchange: (w: Waveform) => void;
    disabled?: boolean;
  } = $props();

  const options: { waveform: Waveform; label: string; path: string }[] = [
    {
      waveform: 'sine',
      label: 'Sine',
      path: 'M0 10 Q5 0 10 10 Q15 20 20 10 Q25 0 30 10 Q35 20 40 10',
    },
    {
      waveform: 'square',
      label: 'Square',
      path: 'M0 16 L0 4 L10 4 L10 16 L20 16 L20 4 L30 4 L30 16 L40 16',
    },
    {
      waveform: 'sawtooth',
      label: 'Saw',
      path: 'M0 16 L10 4 L10 16 L20 4 L20 16 L30 4 L30 16 L40 4',
    },
    {
      waveform: 'triangle',
      label: 'Triangle',
      path: 'M0 16 L10 4 L20 16 L30 4 L40 16',
    },
  ];
</script>

<div class="waveform-picker" role="group" aria-label="Waveform">
  {#each options as opt}
    <button
      class="option"
      class:active={value === opt.waveform}
      {disabled}
      onclick={() => onchange(opt.waveform)}
      aria-pressed={value === opt.waveform}
      title={opt.label}
    >
      <svg viewBox="0 0 40 20" width="40" height="20" aria-hidden="true">
        <path
          d={opt.path}
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
      <span class="label">{opt.label}</span>
    </button>
  {/each}
</div>

<style>
  .waveform-picker {
    display: flex;
    border-radius: 999px;
    background: var(--picker-bg, #1a1a2e);
    border: 1px solid var(--picker-border, rgba(255, 255, 255, 0.1));
    padding: 3px;
    gap: 2px;
  }

  .option {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
    padding: 6px 10px;
    border-radius: 999px;
    border: none;
    background: transparent;
    color: var(--picker-inactive, rgba(255, 255, 255, 0.72));
    cursor: pointer;
    transition: background 0.2s, color 0.2s;
    font-size: 10px;
  }

  .option:disabled {
    cursor: not-allowed;
    opacity: 0.5;
  }

  .option:hover:not(:disabled):not(.active) {
    background: var(--picker-hover, rgba(255, 255, 255, 0.07));
    color: var(--picker-hover-text, rgba(255, 255, 255, 0.7));
  }

  .option.active {
    background: var(--accent, #7c3aed);
    color: #fff;
  }

  .label {
    font-family: inherit;
    font-size: 10px;
    line-height: 1;
  }
</style>
