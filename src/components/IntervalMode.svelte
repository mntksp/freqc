<script lang="ts">
  import type { AudioEngine, Waveform } from "../lib/audio.js";
  import {
    INTERVALS,
    randomRootHz,
    randomIntervalSemitones,
    randomDirection,
    secondNoteHz,
    type IntervalSemitone,
    type IntervalDirection,
  } from "../lib/intervals.js";
  import {
    computeIntervalRound,
    accuracyPct,
    currentStreak,
    type IntervalRound,
  } from "../lib/intervalStats.js";
  import { formatHz } from "../lib/frequency.js";
  import type { RoundState } from "../lib/roundState.js";
  import PlayIntervalButton from "./PlayIntervalButton.svelte";
  import IntervalPicker from "./IntervalPicker.svelte";
  import SubmitButton from "./SubmitButton.svelte";
  import IntervalStatsPanel from "./IntervalStatsPanel.svelte";

  let {
    audio,
    waveform,
  }: {
    audio: AudioEngine;
    waveform: Waveform;
  } = $props();

  // Round state machine: idle → guessing → revealed
  // "playing" state is NOT used — we use a playing boolean for the button pulse
  let roundState = $state<RoundState>("idle");
  let playing = $state(false); // drives PlayIntervalButton pulse

  // Current round targets
  let rootHz = $state(randomRootHz());
  let semitones = $state<IntervalSemitone>(randomIntervalSemitones());
  let direction = $state<IntervalDirection>(randomDirection());
  let secondHz = $derived(secondNoteHz(rootHz, semitones, direction));

  // User guess
  let guess = $state<IntervalSemitone | null>(null);

  // Session log
  let roundsLog = $state<IntervalRound[]>([]);
  let totalRounds = $derived(roundsLog.length);
  let acc = $derived(accuracyPct(roundsLog));
  let streak = $derived(currentStreak(roundsLog));

  let playTimer: ReturnType<typeof setTimeout> | null = null;

  function handlePlay() {
    if (playTimer) clearTimeout(playTimer);
    audio.playMelodicInterval(rootHz, secondHz, waveform);
    playing = true;
    if (roundState === "idle") roundState = "guessing";
    // 2.2s = total melodic duration (1s + 0.2s gap + 1s)
    playTimer = setTimeout(() => {
      playing = false;
    }, 2200);
  }

  function handlePick(n: IntervalSemitone) {
    guess = n;
  }

  function handleSubmit() {
    roundsLog = [
      ...roundsLog,
      computeIntervalRound(rootHz, semitones, direction, guess!),
    ];
    roundState = "revealed";
  }

  function handleNext() {
    rootHz = randomRootHz();
    semitones = randomIntervalSemitones();
    direction = randomDirection();
    guess = null;
    roundState = "idle";
  }
</script>

<PlayIntervalButton
  {waveform}
  onclick={handlePlay}
  {playing}
  disabled={roundState === "revealed"}
/>

<IntervalPicker
  value={guess}
  correctAnswer={roundState === "revealed" ? semitones : null}
  onchange={handlePick}
  disabled={roundState === "idle" || roundState === "revealed"}
/>

{#if roundState === "revealed"}
  <p class="reveal-text">
    {formatHz(rootHz)} → {formatHz(secondHz)},
    {direction}
    {INTERVALS.find((i) => i.semitones === semitones)?.longName}
  </p>
  <SubmitButton label="Next round →" onclick={handleNext} />
{:else}
  <SubmitButton
    label="Submit"
    onclick={handleSubmit}
    disabled={!(roundState === "guessing" && guess !== null)}
  />
{/if}

<IntervalStatsPanel {totalRounds} accuracyPct={acc} {streak} />

<style>
  .reveal-text {
    color: var(--text-muted);
    font-size: 0.875rem;
    text-align: center;
  }
</style>
