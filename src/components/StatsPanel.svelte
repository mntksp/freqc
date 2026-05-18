<script lang="ts">
  import { Tween } from "svelte/motion";
  import { cubicOut } from "svelte/easing";
  import { fly } from "svelte/transition";

  let {
    totalRounds,
    withinRangePct,
    avgAbsCentsError,
  }: {
    totalRounds: number;
    withinRangePct: number;
    avgAbsCentsError: number;
  } = $props();

  const tRounds = new Tween(0, { duration: 600, easing: cubicOut });
  const tWithin = new Tween(0, { duration: 600, easing: cubicOut });
  const tCents = new Tween(0, { duration: 600, easing: cubicOut });

  $effect(() => {
    tRounds.target = totalRounds;
    tWithin.target = withinRangePct;
    tCents.target = avgAbsCentsError;
  });
</script>

{#if totalRounds > 0}
  <div class="stats-panel" transition:fly={{ y: 20, duration: 400 }}>
    <div class="card">
      <div class="value">{Math.round(tRounds.current)}</div>
      <div class="label">Rounds</div>
    </div>
    <div class="card">
      <div class="value">{Math.round(tWithin.current)}%</div>
      <div class="label">Within Range</div>
    </div>
    <div class="card">
      <div class="value">{Math.round(tCents.current)}¢</div>
      <div class="label">Avg Error</div>
    </div>
  </div>
{/if}

<style>
  .stats-panel {
    display: flex;
    gap: 1rem;
    justify-content: center;
    flex-wrap: wrap;
  }

  .card {
    background: var(--card-bg);
    border: 1px solid var(--card-border);
    border-radius: 0.75rem;
    padding: 1rem 1.5rem;
    text-align: center;
    min-width: 6.25rem;
  }

  .value {
    font-size: 1.75rem;
    font-weight: 700;
    color: var(--accent-bright);
    line-height: 1;
    margin-bottom: 0.375rem;
  }

  .label {
    font-size: 0.75rem;
    color: var(--label-color);
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }
</style>
