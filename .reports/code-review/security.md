# Security review — execution plan

Branch: `fix/review-fixes`

Findings from the security review, written so a future session can pick up and act on them. Each finding lists: location, criticality, the actual risk, why it's at that level given the project's local-only scope, and what action (if any) to take.

---

## Context (read first)

This project is **local-only, no hosting** (`CLAUDE.md:3`). That eliminates most web-app threats by construction:

- No backend, no API, no auth, no session/cookies → no CSRF / SQLi / IDOR / auth bugs / SSRF / open redirect
- No `fetch` / `XHR` / `WebSocket` (grep confirmed) → no mixed-content, no exfiltration paths
- No `localStorage` / `sessionStorage` (grep confirmed) → no client-side storage tampering
- No `{@html}` / `innerHTML` / `eval` / `Function` / `document.write` (grep confirmed) → no DOM-injection sinks
- No user-supplied text input — only numeric slider values and waveform-picker button clicks
- `npm audit` → **0 vulnerabilities** across 188 deps (1 prod, 187 dev) at time of review

**Verdict: no CRITICAL / HIGH / MID findings.** All findings below are LOW (defense-in-depth or "would matter only if scope changes"). Most can be deferred until or unless the app ever ships to a public host.

---

## CRITICAL

*None.*

## HIGH

*None.*

## MID

*None.*

## LOW

### L1. CI uses floating major tags for GitHub Actions

**Where:** `.github/workflows/ci.yml:17, 18, 28, 29, 39, 40, 47, 59` — `actions/checkout@v4`, `actions/setup-node@v4`, `actions/cache@v4`, `actions/upload-artifact@v4`

**Risk:** A compromise of any of those action repos could inject code into CI runs.

**Why LOW for this project:**
- Workflow has no secrets configured.
- Uses `pull_request` (not `pull_request_target`), so PRs from forks run with a read-only `GITHUB_TOKEN`.
- Worst-case impact: burned CI minutes. No exfiltration, no repo write.

**Action (deferred, optional):** Pin to commit SHAs, e.g. `actions/checkout@b4ffde65f46336ab88eb53be808477a3936bae11 # v4.1.1`. Use `dependabot.yml` with `package-ecosystem: github-actions` to keep pins updated. Only worth doing if the project starts handling secrets in CI (publishing releases, deploying, etc.).

**Acceptance:** CI still green after pinning. Dependabot PRs land cleanly.

---

### L2. `start.sh` uses `npm install`, not `npm ci`

**Where:** `start.sh:5`

**Risk:** `npm install` may write/update `package-lock.json` and resolve fuzzy versions if the lockfile is absent. `npm ci` is strict lockfile-only.

**Why LOW:** Lockfile is checked in, so today's behavior is effectively deterministic. CI already uses `npm ci`. Local-only impact.

**Action:** Change line 5 to `[ ! -d node_modules ] && npm ci`. Trivial diff; eliminates lockfile drift on first run. Acceptance: `./start.sh` still works on a fresh clone (no `node_modules` present).

---

### L3. No Content-Security-Policy `<meta>` in `index.html`

**Where:** `index.html`

**Risk:** A CSP would prevent inline-script execution and restrict external resource loading — useful as a backstop against future XSS regressions.

**Why LOW:** App is local-only, no remote loading, no string interpolation of user input, no `{@html}`. Nothing for a CSP to defend against today.

**Action (deferred, optional):** If the app is ever hosted publicly, add:

```html
<meta http-equiv="Content-Security-Policy"
      content="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'none'; frame-ancestors 'none'; base-uri 'self'">
```

Note: Svelte's scoped `<style>` blocks typically require `'unsafe-inline'` for styles. Verify the dev server still works under the CSP (Vite's HMR may need adjustment).

**Acceptance:** Production build loads with the CSP and no console errors. Trigger the round flow end-to-end to confirm no violations.

---

### L4. `RangeSlider` doesn't guard against `NaN` from `Number(input.value)`

**Where:** `src/components/RangeSlider.svelte:41-43, 49-51`

**Risk:** A non-numeric input value (`Number('foo')` → `NaN`) would propagate `NaN` into `lowHz`/`highHz` state, breaking stats and rendering.

**Why LOW (and arguably not security):** `<input type="range">` doesn't produce non-numeric values via the UI. Reachable only via crafted programmatic events from the same origin (i.e. by the page itself). No privilege boundary crossed, no exfiltration, no untrusted caller (local-only).

**Action:** Address as part of maintainability fix #1 (RangeSlider clamp rewrite). The slider-space clamp using `Math.min`/`Math.max` will naturally propagate `NaN` differently — when refactoring, add `if (!Number.isFinite(raw)) return;` at the top of each handler. No separate ticket needed.

**Acceptance:** Synthetic `fireEvent.input(low, { target: { value: 'foo' } })` does not invoke `onchange`.

---

### L5. `stop.sh` uses `pkill -f "vite"`

**Where:** `stop.sh:2`

**Risk:** Kills *any* process whose command line matches `vite` — including unrelated Vite dev servers running for other projects on the user's machine.

**Why LOW (not really security):** UX footgun, no privilege escalation, no remote impact. Affects only the user's own local processes.

**Action (optional):** Either:
- (a) Record the PID at start in `.vite.pid` and kill that specifically.
- (b) Narrow the match: `pkill -f "vite.*freqc"` or scope to a port (`lsof -ti:5173 | xargs kill`).
- (c) Leave it — single-developer / single-project setups won't hit this.

**Acceptance:** Running another Vite project elsewhere on the host is unaffected by `./stop.sh`.

---

### L6. `sourceMap: true` in tsconfig

**Where:** `tsconfig.json:10`

**Risk:** Source maps expose original TypeScript source if shipped to a public host.

**Why LOW:** App is local-only. `dist/` is gitignored and never published. Source maps are explicitly desirable for local debugging.

**Action:** No change needed. If hosting is ever added: set `sourceMap: false` for production builds (or configure Vite to emit but not upload them), and verify `dist/` doesn't contain `.map` files in the deployed bundle.

---

## Recommended ongoing hygiene

Even though the current state is clean, these are cheap to set up and catch regressions:

1. **Weekly `npm audit` via Dependabot** — add `.github/dependabot.yml`:

   ```yaml
   version: 2
   updates:
     - package-ecosystem: npm
       directory: /
       schedule:
         interval: weekly
     - package-ecosystem: github-actions
       directory: /
       schedule:
         interval: weekly
   ```

2. **CI step that runs `npm audit --audit-level=high`** — fails the build if a high/critical CVE appears in a transitive dep. Add to the existing `unit` job:

   ```yaml
   - run: npm audit --audit-level=high
   ```

   Trade-off: occasional false-fire on transitive dev deps with no fix available. Use `--omit=dev` if that becomes noisy, since this app has only 1 prod dep.

Both items are LOW-priority but together cover the only realistic future risk surface (third-party dep CVEs).

---

## How to use this plan in a future session

1. Read this file first — and re-read the "Context" section, because criticality changes if the project's "local-only" assumption ever changes.
2. **If still local-only:** L4 piggybacks on maintainability fix #1. Everything else is optional hygiene; skip unless adding ongoing-hygiene items (Dependabot + `npm audit` in CI), which are recommended.
3. **If the project starts being hosted or handles secrets:** re-evaluate L1, L3, L6 — they may upgrade from LOW to MID/HIGH depending on what's exposed.
4. After applying any items, re-run `npm audit` and confirm clean.
