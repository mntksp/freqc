# freqc

Browser-based frequency ear-training app. Local-only, no hosting.

## Core decisions

- **Tech stack:** Svelte 5 + TypeScript + Vite
- **Entry point:** single `./start.sh` (auto-runs `npm ci` on first launch, then `npm run dev -- --open`)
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

## Testing

- **Unit runner:** Vitest (jsdom environment). Tests co-located as `*.test.ts` next to source.
- **Component testing:** `@testing-library/svelte` + `@testing-library/user-event` + `@testing-library/jest-dom`.
- **Audio in tests:** `AudioContext` stubbed via `vi.stubGlobal` in `vitest.setup.ts` — jsdom has no Web Audio. The same setup stubs `matchMedia`, pointer-capture methods, and `Element.animate` so Svelte 5 motion primitives don't blow up under jsdom.
- **E2E:** Playwright (Chromium only) in `e2e/`. Vite dev server auto-started via `webServer` config.
- **Accessibility:** `@axe-core/playwright` runs against each round state (idle / guessing / revealed). Zero violations expected — fix the underlying issue, never suppress. Wait for animations to settle before auditing (axe scores the current opacity, not the steady state).
- **Scope:** lib + interactive components (PlayButton, RangeSlider, WaveformPicker). SubmitButton and StatsPanel are covered by E2E only.

## CI

- **Workflow:** `.github/workflows/ci.yml` runs on `pull_request` to `main` and `push` to `main`.
- **Jobs:** `typecheck`, `unit`, `e2e` in parallel. Node 20, npm cache, Playwright browsers cached separately.
- **Commands:** `npm run typecheck` / `npm test` / `npm run test:e2e`.
- **Failure artifacts:** `playwright-report/` uploaded when E2E fails.
- All three jobs must pass before merge once branch protection is enabled on `main`.

## Style

- Formatter: Prettier (config in `.prettierrc`) with `prettier-plugin-svelte`. Run `npm run format`.
- Linter: ESLint flat config (`eslint.config.js`) with `typescript-eslint` + `eslint-plugin-svelte`. Run `npm run lint`.
- Both run in CI as the `lint` job.
- Svelte 5 conventions per https://svelte.dev/docs/svelte/overview — runes (`$state` / `$derived` / `$effect`), lowercase HTML event attributes, class-based motion primitives (`Tween` / `Spring`).
