# freqc

Browser-based frequency ear-training app. Local-only, no hosting.

## Core decisions

- **Tech stack:** Svelte 5 + TypeScript + Vite
- **Entry point:** single `./start.sh` (auto-runs `npm install` on first launch, then `npm run dev -- --open`)
- **Audio:** Web Audio API directly (`AudioContext` + `OscillatorNode` + `GainNode`). No audio libraries.
- **Frequency range:** 30 Hz – 20,000 Hz
- **Slider scale:** logarithmic — `hz = 30 * (20000/30) ** sliderValue`. Equal slider distance = equal octaves.
- **Random target:** uniform over slider-space (log-uniform over Hz).
- **Waveform:** user-selectable — sine / square / sawtooth / triangle.
- **Feedback after submit:** actual-frequency marker on slider + numeric Hz + running session stats (rounds, within-range %, avg cents error).
- **Animations:** Svelte built-ins only (`transition:`, `animate:`, `spring`, `tweened`). No animation libraries.
- **No backend, no persistence** — session stats are in-memory only.

## Round state machine

`idle` → `playing` (button held) → `guessing` (button released, slider editable) → `revealed` (after submit) → next round resets to `idle`.

## Conventions

- Press-and-hold play (pointer + spacebar). Pure tone, click-free attack/release via 20 ms gain ramps.
- Cents error: `1200 * log2(guessCenterHz / actualHz)`.
- Keyboard accessibility throughout.
