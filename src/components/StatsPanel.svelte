<script lang="ts">
  import { tweened } from 'svelte/motion';
  import { cubicOut } from 'svelte/easing';
  import { fly } from 'svelte/transition';

  let {
    totalRounds,
    withinRangePct,
    avgAbsCentsError,
  }: {
    totalRounds: number;
    withinRangePct: number;
    avgAbsCentsError: number;
  } = $props();

  const tweenedRounds = tweened(0, { duration: 600, easing: cubicOut });
  const tweenedWithin = tweened(0, { duration: 600, easing: cubicOut });
  const tweenedCents = tweened(0, { duration: 600, easing: cubicOut });

  $effect(() => {
    tweenedRounds.set(totalRounds);
    tweenedWithin.set(withinRangePct);
    tweenedCents.set(avgAbsCentsError);
  });
</script>

{#if totalRounds > 0}
  <div class="stats-panel" transition:fly={{ y: 20, duration: 400 }}>
    <div class="card">
      <div class="value">{Math.round($tweenedRounds)}</div>
      <div class="label">Rounds</div>
    </div>
    <div class="card">
      <div class="value">{Math.round($tweenedWithin)}%</div>
      <div class="label">Within Range</div>
    </div>
    <div class="card">
      <div class="value">{Math.round($tweenedCents)}¢</div>
      <div class="label">Avg Error</div>
    </div>
  </div>
{/if}

<style>
  .stats-panel {
    display: flex;
    gap: 16px;
    justify-content: center;
    flex-wrap: wrap;
  }

  .card {
    background: var(--card-bg, #1a1a2e);
    border: 1px solid var(--card-border, rgba(255, 255, 255, 0.08));
    border-radius: 12px;
    padding: 16px 24px;
    text-align: center;
    min-width: 100px;
  }

  .value {
    font-size: 28px;
    font-weight: 700;
    color: var(--accent-bright, #a78bfa);
    line-height: 1;
    margin-bottom: 6px;
  }

  .label {
    font-size: 12px;
    color: var(--label-color, rgba(255, 255, 255, 0.78));
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }
</style>
