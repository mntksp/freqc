<script lang="ts">
  import type { AudioEngine, Waveform } from "../lib/audio.js";
  import type { RoundState } from "../lib/roundState.js";
  import {
    computeRound,
    withinRangePct,
    avgAbsCentsError,
    type Round,
  } from "../lib/stats.js";
  import { randomFrequency, sliderToHz } from "../lib/frequency.js";
  import PlayButton from "./PlayButton.svelte";
  import RangeSlider from "./RangeSlider.svelte";
  import SubmitButton from "./SubmitButton.svelte";
  import StatsPanel from "./StatsPanel.svelte";

  let {
    audio,
    waveform,
  }: {
    audio: AudioEngine;
    waveform: Waveform;
  } = $props();

  let state = $state<RoundState>("idle");
  let targetHz = $state(randomFrequency());
  let actualHz = $state<number | null>(null);
  let lowHz = $state(sliderToHz(0.2));
  let highHz = $state(sliderToHz(0.8));
  let sliderTouched = $state(false);

  let roundsLog = $state<Round[]>([]);
  let totalRounds = $derived(roundsLog.length);
  let withinPct = $derived(withinRangePct(roundsLog));
  let avgCents = $derived(avgAbsCentsError(roundsLog));

  $effect(() => {
    if (state === "playing") {
      audio.start(targetHz, waveform);
    }
  });

  function handlePress() {
    if (state === "idle" || state === "guessing") {
      audio.start(targetHz, waveform);
      state = "playing";
    }
  }

  function handleRelease() {
    if (state === "playing") {
      audio.stop();
      state = "guessing";
    }
  }

  function handleSliderChange(low: number, high: number) {
    lowHz = low;
    highHz = high;
    sliderTouched = true;
  }

  function handleSubmit() {
    if (audio.isPlaying) {
      audio.stop();
    }
    actualHz = targetHz;
    roundsLog = [...roundsLog, computeRound(targetHz, lowHz, highHz)];
    state = "revealed";
  }

  function handleNextRound() {
    targetHz = randomFrequency();
    actualHz = null;
    lowHz = sliderToHz(0.2);
    highHz = sliderToHz(0.8);
    sliderTouched = false;
    state = "idle";
  }
</script>

<PlayButton
  playing={state === "playing"}
  onpress={handlePress}
  onrelease={handleRelease}
  {waveform}
/>

<RangeSlider
  {lowHz}
  {highHz}
  {actualHz}
  onchange={handleSliderChange}
  disabled={state === "revealed"}
/>

{#if state === "revealed"}
  <SubmitButton label="Next round →" onclick={handleNextRound} />
{:else}
  <SubmitButton
    label="Submit"
    onclick={handleSubmit}
    disabled={!(state === "guessing" && sliderTouched)}
  />
{/if}

<StatsPanel
  {totalRounds}
  withinRangePct={withinPct}
  avgAbsCentsError={avgCents}
/>
