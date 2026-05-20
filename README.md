# freqc

Browser-based frequency ear-training app. No account, no backend — everything runs locally.

## Getting started

```sh
./start.sh
```

Installs dependencies on first run, then opens the app at `http://localhost:5173`.

---

## Training modes

### Frequency mode

![Frequency mode](docs/screenshot-frequency-idle.png)

1. Hold the **play button** (or press and hold **Space**) to hear a pure tone somewhere between 30 Hz and 20 kHz.
2. Drag the two **range slider** handles to bracket where you think the frequency falls.
3. Hit **Submit** — the actual frequency appears as a marker on the slider, and your session stats update.

Accuracy is reported as **cents error** (`1200 × log₂(guessCenter / actual)`) and a **within-range %**.

### Interval mode

![Interval mode](docs/screenshot-interval-idle.png)

1. Hold the **play button** to hear two tones played in sequence (a melodic interval).
2. Click the interval button that matches what you heard — minor 2nd through octave.
3. Hit **Submit** to see whether you were right, plus your running accuracy and current streak.

---

## Controls

| Action        | Input                               |
| ------------- | ----------------------------------- |
| Play tone     | Hold play button or hold **Space**  |
| Adjust range  | Drag slider thumbs                  |
| Pick interval | Click an interval button            |
| Submit guess  | Click **Submit** or press **Enter** |

---

## Waveform

Choose between **Sine**, **Square**, **Saw**, and **Triangle** to change the timbre of the tones. The waveform picker is visible at the top of the app at all times.

---

## Development

```sh
npm run dev        # dev server
npm test           # unit tests (Vitest)
npm run test:e2e   # E2E tests (Playwright)
npm run typecheck  # TypeScript check
npm run lint       # ESLint + Prettier
npm run format     # auto-format
```

**Stack:** Svelte 5 · TypeScript · Vite · Web Audio API
