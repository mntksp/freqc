<script lang="ts">
  import { onDestroy } from "svelte";
  import { AudioEngine, type Waveform } from "./lib/audio.js";
  import {
    computeRound,
    withinRangePct,
    avgAbsCentsError,
    type Round,
  } from "./lib/stats.js";
  import { randomFrequency, sliderToHz } from "./lib/frequency.js";
  import PlayButton from "./components/PlayButton.svelte";
  import RangeSlider from "./components/RangeSlider.svelte";
  import WaveformPicker from "./components/WaveformPicker.svelte";
  import SubmitButton from "./components/SubmitButton.svelte";
  import StatsPanel from "./components/StatsPanel.svelte";

  type RoundState = "idle" | "playing" | "guessing" | "revealed";

  let state = $state<RoundState>("idle");
  let targetHz = $state(randomFrequency());
  let actualHz = $state<number | null>(null);
  let lowHz = $state(sliderToHz(0.2));
  let highHz = $state(sliderToHz(0.8));
  let waveform = $state<Waveform>("sine");
  let sliderTouched = $state(false);

  let roundsLog = $state<Round[]>([]);
  let totalRounds = $derived(roundsLog.length);
  let withinPct = $derived(withinRangePct(roundsLog));
  let avgCents = $derived(avgAbsCentsError(roundsLog));

  const audio = new AudioEngine();

  onDestroy(() => audio.dispose());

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

  function handleWaveformChange(w: Waveform) {
    waveform = w;
    if (state === "playing") {
      audio.start(targetHz, waveform);
    }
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

<div class="app">
  <header>
    <h1>freqc</h1>
  </header>

  <main>
    <WaveformPicker
      value={waveform}
      onchange={handleWaveformChange}
      disabled={state === "revealed"}
    />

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
  </main>
</div>
