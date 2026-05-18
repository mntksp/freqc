<script lang="ts">
  let {
    label,
    onclick,
    disabled = false,
  }: {
    label: string;
    onclick: () => void;
    disabled?: boolean;
  } = $props();
</script>

<button class="submit-btn" {disabled} {onclick}>
  {label}
</button>

<style>
  .submit-btn {
    padding: 0.75rem 2rem;
    border-radius: 0.5rem;
    border: 2px solid var(--accent);
    background: var(--accent);
    color: #fff;
    font-size: 1rem;
    font-weight: 600;
    cursor: pointer;
    transition:
      background 0.15s,
      transform 0.1s,
      box-shadow 0.15s;
    box-shadow: 0 2px 8px rgba(124, 58, 237, 0.3);
  }

  .submit-btn:hover:not(:disabled) {
    background: var(--accent-hover);
    border-color: var(--accent-hover);
    box-shadow: 0 4px 16px rgba(124, 58, 237, 0.5);
  }

  .submit-btn:active:not(:disabled) {
    transform: scale(0.97);
    box-shadow: 0 1px 4px rgba(124, 58, 237, 0.3);
  }

  .submit-btn:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 0.25rem;
  }

  .submit-btn:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
</style>
