<script lang="ts">
  import { Spring } from "svelte/motion";
  import type { Waveform } from "../lib/audio.js";

  let {
    onpress,
    onrelease,
    playing,
    waveform = "sine",
  }: {
    onpress: () => void;
    onrelease: () => void;
    playing: boolean;
    waveform?: Waveform;
  } = $props();

  const paths: Record<Waveform, string> = {
    sine: "M0 12 Q5 4 10 12 Q15 20 20 12 Q25 4 30 12 Q35 20 40 12",
    square: "M0 20 L0 4 L10 4 L10 20 L20 20 L20 4 L30 4 L30 20 L40 20",
    sawtooth: "M0 20 L10 4 L10 20 L20 4 L20 20 L30 4 L30 20 L40 4",
    triangle: "M0 20 L10 4 L20 20 L30 4 L40 20",
  };

  let pressed = $state(false);
  const scale = Spring.of(() => (playing ? 0.93 : 1), {
    stiffness: 0.3,
    damping: 0.6,
  });

  function handlePointerDown(e: PointerEvent) {
    if (pressed) return;
    pressed = true;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    onpress();
  }

  function handlePointerUp() {
    if (!pressed) return;
    pressed = false;
    onrelease();
  }

  function handlePointerCancel() {
    if (!pressed) return;
    pressed = false;
    onrelease();
  }

  function handleKeyDown(e: KeyboardEvent) {
    if (e.key === " ") {
      e.preventDefault();
      if (!pressed) {
        pressed = true;
        onpress();
      }
    }
  }

  function handleKeyUp(e: KeyboardEvent) {
    if (e.key === " " && pressed) {
      pressed = false;
      onrelease();
    }
  }
</script>

<button
  class="play-btn"
  class:playing
  tabindex="0"
  aria-label="Play tone (hold)"
  style="transform: scale({scale.current})"
  onpointerdown={handlePointerDown}
  onpointerup={handlePointerUp}
  onpointercancel={handlePointerCancel}
  onkeydown={handleKeyDown}
  onkeyup={handleKeyUp}
>
  <svg viewBox="0 0 40 24" width="60" height="36" aria-hidden="true">
    <path
      d={paths[waveform]}
      fill="none"
      stroke="currentColor"
      stroke-width="2.5"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
  </svg>
</button>

<style>
  .play-btn {
    width: 7.5rem;
    height: 7.5rem;
    border-radius: 50%;
    border: 2px solid var(--accent);
    background: var(--btn-bg);
    color: var(--accent);
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    outline: none;
    transition:
      border-color 0.2s,
      background 0.2s;
    box-shadow: 0 0 0 0 transparent;
    user-select: none;
    touch-action: none;
  }

  .play-btn:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 0.25rem;
  }

  .play-btn:hover {
    background: var(--btn-hover-bg);
  }

  .play-btn.playing {
    animation: pulse-glow 1s ease-in-out infinite;
    border-color: var(--accent-bright);
    color: var(--accent-bright);
  }

  @keyframes pulse-glow {
    0%,
    100% {
      box-shadow: 0 0 8px 2px rgba(124, 58, 237, 0.4);
    }
    50% {
      box-shadow: 0 0 24px 8px rgba(124, 58, 237, 0.7);
    }
  }
</style>
