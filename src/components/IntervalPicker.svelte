<script lang="ts">
  import { INTERVALS } from "../lib/intervals.js";
  import type { IntervalSemitone } from "../lib/intervals.js";

  let {
    value,
    correctAnswer,
    onchange,
    disabled = false,
  }: {
    value: IntervalSemitone | null;
    correctAnswer: IntervalSemitone | null;
    onchange: (n: IntervalSemitone) => void;
    disabled?: boolean;
  } = $props();
</script>

<div class="interval-picker">
  {#each INTERVALS as interval (interval.semitones)}
    <button
      class="btn"
      class:active={value === interval.semitones && correctAnswer === null}
      class:result-correct={correctAnswer !== null &&
        interval.semitones === correctAnswer}
      class:result-incorrect={correctAnswer !== null &&
        interval.semitones !== correctAnswer &&
        interval.semitones === value}
      title={interval.longName}
      aria-pressed={value === interval.semitones}
      disabled={disabled || correctAnswer !== null}
      onclick={() => onchange(interval.semitones)}
    >
      {interval.shortName}
    </button>
  {/each}
</div>

<style>
  .interval-picker {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 0.5rem;
    width: 100%;
  }

  .btn {
    padding: 0.5rem 0.25rem;
    border-radius: 0.5rem;
    border: 1px solid var(--picker-border);
    background: var(--picker-bg);
    color: var(--picker-inactive);
    cursor: pointer;
    font-size: 0.75rem;
    font-weight: 600;
    font-family: inherit;
    transition:
      background 0.15s,
      color 0.15s,
      border-color 0.15s;
  }

  .btn:hover:not(:disabled):not(.active):not(.result-correct):not(
      .result-incorrect
    ) {
    background: var(--picker-hover);
    color: var(--picker-hover-text);
  }

  .btn.active {
    background: var(--accent);
    color: #fff;
    border-color: var(--accent);
  }

  .btn.result-correct {
    background: var(--correct-bg);
    color: var(--correct);
    border-color: var(--correct);
  }

  .btn.result-incorrect {
    background: var(--incorrect-bg);
    color: var(--incorrect);
    border-color: var(--incorrect);
  }

  .btn:disabled {
    cursor: not-allowed;
    opacity: 0.6;
  }

  .btn.result-correct:disabled,
  .btn.result-incorrect:disabled {
    opacity: 1;
  }
</style>
