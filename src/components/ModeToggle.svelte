<script lang="ts">
  type Mode = "frequency" | "interval";

  let {
    value,
    onchange,
    disabled = false,
  }: {
    value: Mode;
    onchange: (m: Mode) => void;
    disabled?: boolean;
  } = $props();
</script>

<div class="mode-toggle" role="group" aria-label="Training mode">
  <button
    class="option"
    class:active={value === "frequency"}
    {disabled}
    onclick={() => onchange("frequency")}
    aria-pressed={value === "frequency"}
  >
    Freq
  </button>
  <button
    class="option"
    class:active={value === "interval"}
    {disabled}
    onclick={() => onchange("interval")}
    aria-pressed={value === "interval"}
  >
    Interval
  </button>
</div>

<style>
  .mode-toggle {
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
</style>
