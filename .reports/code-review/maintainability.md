# Maintainability & complexity — execution plan

Branch: `fix/review-fixes`

Findings from the maintainability review, written so a future session can pick up and act on them. Each item lists: location, problem, fix, and acceptance check.

Order: tackle **P1** items first (correctness + footguns), then **P2** (clarity), then **P3** (nits). Each item is independently committable.

---

## P1 — Correctness & footguns

### 1. Fix thumb-gap clamp in `RangeSlider.svelte`

**Where:** `src/components/RangeSlider.svelte:40-54`

**Problem:** Clamping uses `sliderToHz(1/1000)` (≈30.2 Hz) as a *frequency* delta subtracted from the other thumb's Hz value. This makes the minimum gap a fixed ~30 Hz regardless of position on the log scale — huge at the low end, vanishing at the high end. The intent is "thumbs can't overlap in slider-space."

**Fix:** Clamp in slider integer-space (0–1000), then convert to Hz.

```ts
function handleLowInput(e: Event) {
  const raw = Number((e.target as HTMLInputElement).value);
  const clamped = Math.min(raw, highSlider - 1);
  onchange(sliderToHz(clamped / 1000), highHz);
}

function handleHighInput(e: Event) {
  const raw = Number((e.target as HTMLInputElement).value);
  const clamped = Math.max(raw, lowSlider + 1);
  onchange(lowHz, sliderToHz(clamped / 1000));
}
```

Optionally extract a `clampSlider(raw, min, max)` helper, but two near-identical handlers are fine.

**Acceptance:**
- Existing tests "low thumb cannot cross above high" / "high thumb cannot cross below low" still pass.
- Add a test: with `lowHz = sliderToHz(0.9)`, push low to `'1000'` → resulting low must be `< highHz` and the *slider-space gap* should be exactly 1 unit.
- Add a test: with `lowHz = sliderToHz(0.01)`, push low to `'1000'` → resulting low must be `< highHz`, gap still 1 slider unit (not ~30 Hz).

---

### 2. Stop mirroring `SessionStats` getters into App `$state`

**Where:** `src/App.svelte:22-25, 67-71`

**Problem:** Three `$state` variables (`rounds`, `withinPct`, `avgCents`) shadow three class getters and have to be manually copied in `handleSubmit`. Adding a fourth stat means remembering four sync points. Class is not reactive on its own, hence the mirror.

**Fix (preferred):** Replace the imperative class with a reactive array of rounds in `App.svelte`, and use `$derived` for totals. Move the per-round derivation (`withinRange`, `absCentsError`) into a pure helper in `lib/stats.ts` so it stays tested in isolation.

Sketch:

```ts
// lib/stats.ts — keep computeRound pure; drop the class
export interface Round {
  actualHz: number;
  guessLowHz: number;
  guessHighHz: number;
  withinRange: boolean;
  absCentsError: number;
}

export function computeRound(actualHz: number, guessLowHz: number, guessHighHz: number): Round {
  const withinRange = isWithinRange(actualHz, guessLowHz, guessHighHz);
  const guessCenterHz = Math.sqrt(guessLowHz * guessHighHz);
  const absCentsError = Math.abs(centsError(guessCenterHz, actualHz));
  return { actualHz, guessLowHz, guessHighHz, withinRange, absCentsError };
}

export function withinRangePct(rounds: readonly Round[]): number { … }
export function avgAbsCentsError(rounds: readonly Round[]): number { … }
```

```svelte
// App.svelte
let roundsLog = $state<Round[]>([]);
let totalRounds = $derived(roundsLog.length);
let withinPct = $derived(withinRangePct(roundsLog));
let avgCents = $derived(avgAbsCentsError(roundsLog));
```

`handleSubmit` becomes: `roundsLog = [...roundsLog, computeRound(targetHz, lowHz, highHz)]`.

**Fallback (smaller diff):** Keep `SessionStats` but expose a single `snapshot()` returning `{ totalRounds, withinRangePct, avgAbsCentsError }` and store one `$state` of that. Still only one sync point.

**Acceptance:**
- Existing `stats.test.ts` ports to pure functions (or stays as-is if `SessionStats` is kept).
- E2E `stats panel counts rounds across multiple submissions` still passes.
- Removing one of the three displayed metrics from App should require touching exactly one site.

---

### 3. Replace `waitForTimeout` in E2E with deterministic waits

**Where:** `e2e/round-flow.spec.ts:15, 17, 89`; `e2e/a11y.spec.ts:16, 28` (sleeps for "audio played" pacing); `e2e/a11y.spec.ts:40` (waiting for stats animation to settle — this one is justified, leave alone or replace with a reduced-motion strategy).

**Problem:** Hard-coded sleeps (30/50/100 ms) are flaky on slow CI runners and slow down green runs unnecessarily.

**Fix:** After `pointerdown`, await the visual signal: `await expect(playBtn).toHaveClass(/playing/)`. After `pointerup`, await `await expect(playBtn).not.toHaveClass(/playing/)`. Drop the intermediate `waitForTimeout`. Leave the `waitForTimeout(800)` in `a11y.spec.ts:40` — axe needs steady-state opacity and there's no DOM signal for animation completion (or: gate it behind `prefers-reduced-motion` set via Playwright `emulateMedia` so animations are instant).

**Acceptance:**
- E2E suite passes locally and in CI with the sleeps removed.
- No new flakiness introduced (run the suite ~3× to confirm).

---

## P2 — Test brittleness & redundancy

### 4. Stop asserting on z-index integers in `RangeSlider.test.ts`

**Where:** `src/components/RangeSlider.test.ts:150, 165, 182`

**Problem:** Tests assert `low.style.zIndex === '4'`. Changing CSS stacking (e.g. switching to z-indices 10/20) breaks tests for no behavioral reason.

**Fix:** Expose the active thumb semantically — easiest is a `data-active-thumb="low" | "high"` attribute on `.track-container`, or a `.is-active` class on the active `<input>`. Tests assert on that. CSS uses the same hook for z-index.

```svelte
<div class="track-container" data-active-thumb={activeThumb} ...>
  <input class="thumb thumb-low" class:is-active={activeThumb === 'low'} ... />
  <input class="thumb thumb-high" class:is-active={activeThumb === 'high'} ... />
```

CSS:

```css
.thumb { z-index: 2; }
.thumb-high { z-index: 3; }      /* default stack */
.thumb.is-active { z-index: 4; }
```

**Acceptance:**
- All three z-index tests assert on `data-active-thumb` (or class), not numeric z-index.
- Visual stacking unchanged manually.

---

### 5. Delete the redundant `WaveformPicker` click test

**Where:** `src/components/WaveformPicker.test.ts:40-45`

**Problem:** "clicking an option fires onchange with the corresponding waveform" tests Saw only; the next test ("each waveform maps to the correct onchange value") covers all four including Saw — strict superset.

**Fix:** Delete lines 40-45 (the single-case test).

**Acceptance:** Coverage on `WaveformPicker.svelte` unchanged (look at vitest's per-file coverage if running with `--coverage`).

---

## P3 — Nits & polish

### 6. Drop CSS variable fallbacks in components

**Where:** All `*.svelte` `<style>` blocks (e.g. `PlayButton.svelte:97-99`, `WaveformPicker.svelte:67-71`, etc.).

**Problem:** `var(--accent, #7c3aed)` duplicates the literal from `:root` in `app.css`. If `--accent` changes in `app.css`, the fallbacks silently drift. `app.css` is imported in `main.ts` before mount, so `:root` is always present.

**Fix:** Either:
- (a) Drop the fallbacks: `var(--accent)`.
- (b) Move tokens to `src/styles/tokens.css`, import from `app.css` only — same net effect, slightly cleaner separation.

**Acceptance:**
- Visual diff is zero (the runtime always resolves from `:root`).
- Grepping for hex literals in `*.svelte` should return effectively nothing.

---

### 7. Centralize the canonical waveform ordering

**Where:** `src/lib/audio.ts:1`, `src/components/PlayButton.svelte:17-22`, `src/components/WaveformPicker.svelte:14-35`.

**Problem:** SVG paths legitimately differ between sizes, so paths stay local — but the *ordering* and the set of waveforms is duplicated.

**Fix:** Add to `lib/audio.ts`:

```ts
export const WAVEFORMS: readonly Waveform[] = ['sine', 'square', 'sawtooth', 'triangle'];
```

`WaveformPicker.svelte` iterates `WAVEFORMS` and looks up its path map. `PlayButton.svelte` doesn't iterate — just keeps its local path map keyed by `Waveform` (unchanged). Net win: if a 5th waveform is ever added, only `audio.ts` + path maps change, never the iteration order.

**Acceptance:** Existing test "each waveform maps to the correct onchange value" still passes.

---

### 8. Decide `SessionStats.getRounds()` fate

**Where:** `src/lib/stats.ts:48-50`

**Problem:** Only used in `stats.test.ts`. Either it's a public introspection API (kept), or it's a test-only escape hatch (drop and cast through in tests).

**Fix:** If item #2 is done with the "replace the class" approach, this evaporates. Otherwise: drop it; the test that uses it (`getRounds returns recorded round metadata`) is already covered by the assertions on `totalRounds` + `withinRangePct` + `avgAbsCentsError`.

**Acceptance:** `stats.test.ts` passes without `getRounds`.

---

### 9. Audio dispose via `onDestroy`

**Where:** `src/App.svelte:29-33`

**Problem:** `$effect(() => () => audio.dispose())` works but reads obliquely — it's an effect with no body, used only for cleanup.

**Fix:**

```svelte
import { onDestroy } from 'svelte';
onDestroy(() => audio.dispose());
```

**Acceptance:** No behavioral change; `AudioEngine.dispose` still called on unmount (verify with a quick console log or by inspecting the existing E2E flow if it exercises navigation away).

---

### 10. Consider `noUncheckedIndexedAccess` in tsconfig

**Where:** `tsconfig.json:13` area.

**Problem:** Several `arr[0]` / `arr[arr.length - 1]` patterns assume non-empty. `strict: true` doesn't catch these.

**Fix:** Add `"noUncheckedIndexedAccess": true`. Fix the resulting type errors (mostly in tests + `audio.test.ts` helpers).

**Trade-off:** More `!` / guards in test helpers. Worth it for production code; debatable for tests. Decide before doing the work — could be deferred.

**Acceptance:** `npm run typecheck` clean.

---

## Out of scope (don't touch)

- `lib/frequency.ts` is fully covered and clean.
- `AudioEngine` lifecycle (lazy ctx, regression guard, idempotent dispose) is sound.
- `vitest.setup.ts` stubs are correct.
- CI config is fine.

## How to use this plan in a future session

1. Read this file first.
2. Pick one P1 item, create a focused commit for it. Run `npm run typecheck && npm test && npm run test:e2e` before committing.
3. Repeat. Don't bundle P1 fixes with P2/P3 — they're separable for review.
4. After all P1+P2 items, the file can be deleted or moved to `.reports/code-review/done/`.
