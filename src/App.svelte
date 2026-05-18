<script lang="ts">
  import { onDestroy } from "svelte";
  import { AudioEngine, type Waveform } from "./lib/audio.js";
  import WaveformPicker from "./components/WaveformPicker.svelte";
  import ModeToggle from "./components/ModeToggle.svelte";
  import FrequencyMode from "./components/FrequencyMode.svelte";
  import IntervalMode from "./components/IntervalMode.svelte";

  type Mode = "frequency" | "interval";

  let mode = $state<Mode>("frequency");
  let waveform = $state<Waveform>("sine");

  const audio = new AudioEngine();
  onDestroy(() => audio.dispose());

  function handleModeChange(m: Mode) {
    if (m === mode) return;
    if (audio.isPlaying) audio.stop();
    mode = m;
  }

  function handleWaveformChange(w: Waveform) {
    waveform = w;
  }
</script>

<div class="app">
  <header>
    <h1>freqc</h1>
  </header>

  <main>
    <div class="top-controls">
      <WaveformPicker value={waveform} onchange={handleWaveformChange} />
      <ModeToggle value={mode} onchange={handleModeChange} />
    </div>

    {#if mode === "frequency"}
      <FrequencyMode {audio} {waveform} />
    {:else}
      <IntervalMode {audio} {waveform} />
    {/if}
  </main>
</div>
