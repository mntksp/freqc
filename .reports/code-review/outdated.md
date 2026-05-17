# Outdated code & libraries — execution plan

Branch: `fix/review-fixes`

Findings from the outdated-code review, written so a future session can pick up and act on them. Each item lists: location, problem, fix, and acceptance check.

Order: tackle in the recommended sequence at the bottom — `@types/node` first (risk-free), then code-level migrations, then infra major bumps.

---

## Snapshot at review time

`npm outdated`:

| Package | Current | Latest | Gap |
|---|---|---|---|
| `vite` | 6.4.2 | 8.0.13 | **+2 major** |
| `@sveltejs/vite-plugin-svelte` | 5.1.1 | 7.1.2 | **+2 major** |
| `typescript` | 5.9.3 | 6.0.3 | +1 major |
| `@types/node` | 25.8.0 | (latest) | runtime mismatch — see D5 |

Already on latest: `svelte@5.55.7`, `@playwright/test@1.60.0`, `vitest@4.1.6`, `jsdom@29.1.1`, `@testing-library/svelte@5.3.1`, `@testing-library/user-event@14.6.1`, `@testing-library/jest-dom@6.9.1`, `@axe-core/playwright@4.11.3`.

`npm audit` → clean.

---

## D1. Migrate `tweened` / `spring` (function API) to `Tween` / `Spring` classes

**Where:**
- `src/components/PlayButton.svelte:1, 25, 28, 73` — uses `spring()`
- `src/components/StatsPanel.svelte:2, 16-18, 22-24, 30, 34, 38` — uses `tweened()`

**Problem:** `tweened` and `spring` from `svelte/motion` are the Svelte 3/4 store-style API. Svelte 5 ships class-based `Tween` and `Spring` primitives that integrate with runes (`.current` read, `.target` / `.set()` write) and avoid the `$store` auto-subscription syntax. The function APIs still work today but are the legacy path and flagged for eventual removal. Verified via Context7 against current `/sveltejs/svelte` docs.

**Fix — `PlayButton.svelte`:**

Option A (direct port):
```svelte
import { Spring } from 'svelte/motion';
const scale = new Spring(1, { stiffness: 0.3, damping: 0.6 });
$effect(() => { scale.target = playing ? 0.93 : 1; });
<!-- template: -->
style="transform: scale({scale.current})"
```

Option B (eliminates the `$effect` entirely, more idiomatic):
```svelte
const scale = Spring.of(() => (playing ? 0.93 : 1), { stiffness: 0.3, damping: 0.6 });
<!-- template: -->
style="transform: scale({scale.current})"
```

Prefer Option B — `Spring.of()` declaratively tracks the input.

**Fix — `StatsPanel.svelte`:**

```svelte
import { Tween } from 'svelte/motion';
import { cubicOut } from 'svelte/easing';

const tRounds = new Tween(0, { duration: 600, easing: cubicOut });
const tWithin = new Tween(0, { duration: 600, easing: cubicOut });
const tCents  = new Tween(0, { duration: 600, easing: cubicOut });

$effect(() => {
  tRounds.target = totalRounds;
  tWithin.target = withinRangePct;
  tCents.target  = avgAbsCentsError;
});

<!-- template: -->
{Math.round(tRounds.current)}
{Math.round(tWithin.current)}%
{Math.round(tCents.current)}¢
```

(Or `Tween.of(() => totalRounds, …)` style if you prefer no `$effect`. Three separate `Tween.of` constructors instead of one effect setting three targets — pick whichever reads better.)

**Pros:**
- Idiomatic Svelte 5; pairs naturally with runes.
- Future-proof — function-style API is the older path.
- Drops `$` store-subscription noise.

**Cons:**
- Code churn across two components.
- Existing tests don't read motion stores directly, so they likely pass unchanged. Verify.

**Acceptance:**
- `npm run typecheck && npm test && npm run test:e2e` all green.
- No `tweened` / `spring` imports remain in `src/` (grep confirms).
- E2E `stats panel counts rounds across multiple submissions` still shows the counter animation.
- PlayButton press-scale animation still visible manually.

---

## D2. Vite 6 → 8 + `@sveltejs/vite-plugin-svelte` 5 → 7

**Where:** `package.json` (`vite`, `@sveltejs/vite-plugin-svelte`), `.github/workflows/ci.yml:20, 31, 42` (`node-version: 20`).

**Problem:** Two majors behind on Vite. Plugin and Vite move together — `vite-plugin-svelte@7` peer-requires `vite@^8` and `svelte@^5.46.4` (we're on `5.55.7` ✅). Vite 8 also raises the Node engines floor to `^20.19.0 || >=22.12.0`, so CI's bare `node-version: 20` no longer satisfies it.

**Fix:**

1. Bump CI Node version in `.github/workflows/ci.yml` (three jobs):
   ```yaml
   - uses: actions/setup-node@v4
     with:
       node-version: 22       # or '20.19' to stay on Node 20 LTS line
       cache: npm
   ```
2. Bump deps in `package.json`:
   ```bash
   npm install -D vite@^8 @sveltejs/vite-plugin-svelte@^7
   ```
3. Run `npm run dev` locally — verify HMR works, audit any console warnings.
4. Run the full test suite.

**Breaking changes relevant to this project:**
- Vite 7 dropped Node 18; Vite 8 raised again. CI bump above covers it.
- Vite 8 reworked default Sass/LESS handling — **not used here**, no impact.
- Vite 8 changes to Environment API — **not touched here**, no impact.
- `vite.config.ts` is a single line; no custom plugins or middleware.

**Pros:**
- Stays on supported security/perf line.
- Required for plugin updates going forward.

**Cons:**
- Coupled bump (can't split Vite from plugin).
- Forces CI Node version bump.

**Acceptance:**
- `npm run dev` starts and HMR works.
- `npm run build` succeeds (even though we don't deploy — sanity check).
- All three CI jobs green on the upgrade PR.
- No deprecation warnings in dev server output.

---

## D3. TypeScript 5.9 → 6.0

**Where:** `package.json` (`typescript`).

**Problem:** One major behind. Engines `>=14.17` — no environment concern. With `strict: true` and a small codebase, the upgrade should be near-uneventful, but TS 6 introduces stricter narrowing in a few cases and removes some long-deprecated flags.

**Fix:**
```bash
npm install -D typescript@^6
npm run typecheck
```

Fix any new errors that surface. Most likely site for friction: `audio.test.ts:35` (`(engine as any).ctx`) and other `as any` casts, which TS 6 may flag differently. Easy to address inline.

**Pros:**
- Stays on supported line.
- Improved diagnostics.

**Cons:**
- A handful of strictness changes may surface; usually trivial.

**Acceptance:** `npm run typecheck` clean. No suppressed errors added (`@ts-ignore` / `@ts-expect-error`).

---

## D4. `@playwright/test` and `@axe-core/playwright` — no action

Both on latest at review time. Listed here only so the next reviewer doesn't redo this check unnecessarily. Re-verify with `npm outdated` when next revisiting.

---

## D5. `@types/node@25` vs Node 20 in CI — mismatch

**Where:** `package.json` (`@types/node`), `.github/workflows/ci.yml` (`node-version: 20`).

**Problem:** `@types/node` major mirrors the Node release line it types. Project pins `^25` (Node 25 pre-release / current line) while CI runs Node 20 LTS. This codebase touches almost no Node APIs (only `process.env` in three config files), so the impact is minimal — but the types can describe APIs the runtime doesn't have, which is wrong on principle.

**Fix:**
```bash
npm install -D @types/node@^20
```

If/when CI is bumped to Node 22 as part of D2, also bump to `@types/node@^22`.

**Pros:** types reflect reality. **Cons:** none.

**Acceptance:** `npm run typecheck` clean. Major matches `node-version` in CI workflow.

---

## Recommended order

1. **D5** — risk-free type alignment. One-line dependency change. Do first.
2. **D1** — Svelte motion API migration. Pure Svelte-side, no infra moving parts. Independently committable per component if you want to split.
3. **D2** — Vite 8 + plugin 7 + CI Node bump. Single coordinated PR (peer-locked).
4. **D3** — TypeScript 6. Last and easiest to revert.

Acceptance gate for each step: `npm run typecheck && npm test && npm run test:e2e` all green.

Do not bundle D1 with D2 — keep code migrations separate from infra bumps so a regression is easy to localize.

---

## How to use this plan in a future session

1. Re-run `npm outdated` first — gaps may have shifted since this report was written.
2. Pick one item, scoped commit, run the full acceptance gate before committing.
3. After all items, this file can move to `.reports/code-review/done/`.
