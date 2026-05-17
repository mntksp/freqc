# Style review — execution plan

Branch: `fix/review-fixes`

Findings from the style review, written so a future session can pick up and act on them. Each item lists: location, problem, fix, and acceptance check.

Order: tackle **S1 first** (everything else is downstream of having a formatter/linter), then **MID**, then **LOW**.

---

## Reference source (add to `CLAUDE.md`)

`CLAUDE.md` currently has no style section. Once S1 is done, add a `## Style` section to `CLAUDE.md` referencing:

- **Prettier** (default config) + **`prettier-plugin-svelte`** — formats `.ts`, `.svelte`, `.css`, JSON, MD
- **ESLint flat config** with **`typescript-eslint`** + **`eslint-plugin-svelte`** — correctness + style rules a formatter can't catch
- **Svelte 5 conventions** (per `svelte.dev` docs): lowercase event attributes (`onclick`), runes over stores, explicit `.svelte` extensions on component imports, no Svelte 4 `on:` syntax

This is the de-facto Svelte 5 + TS toolchain. Pinning a more opinionated guide (Airbnb/Google) is overkill for a single-author project — Prettier defaults + ESLint `recommended` is the standard pick.

Suggested `CLAUDE.md` snippet to add:

```markdown
## Style

- Formatter: Prettier (config in `.prettierrc`) with `prettier-plugin-svelte`. Run `npm run format`.
- Linter: ESLint flat config (`eslint.config.js`) with `typescript-eslint` + `eslint-plugin-svelte`. Run `npm run lint`.
- Both run in CI as the `lint` job.
- Svelte 5 conventions per https://svelte.dev/docs/svelte/overview — runes (`$state` / `$derived` / `$effect`), lowercase HTML event attributes, class-based motion primitives (`Tween` / `Spring`).
```

---

## HIGH

### S1. No formatter / linter configured

**Where:** Repo root — no `.prettierrc`, no `eslint.config.js`, no `.editorconfig`, no `format` / `lint` scripts in `package.json`.

**Problem:** The codebase is currently consistent only because one person wrote all of it. Nothing enforces consistency in CI; any second contributor (or a different editor on the same machine) will drift immediately. Every other finding in this report is downstream of this gap.

**Fix:**

1. Install dev deps:
   ```bash
   npm install -D prettier prettier-plugin-svelte \
     eslint @eslint/js typescript-eslint eslint-plugin-svelte \
     globals
   ```

2. Add `.prettierrc`:
   ```json
   {
     "plugins": ["prettier-plugin-svelte"],
     "overrides": [{ "files": "*.svelte", "options": { "parser": "svelte" } }]
   }
   ```

3. Add `.prettierignore`:
   ```
   node_modules
   dist
   playwright-report
   test-results
   coverage
   package-lock.json
   ```

4. Add `eslint.config.js` (flat config, ES module — project is `"type": "module"`):
   ```js
   import js from '@eslint/js';
   import ts from 'typescript-eslint';
   import svelte from 'eslint-plugin-svelte';
   import globals from 'globals';

   export default [
     js.configs.recommended,
     ...ts.configs.recommended,
     ...svelte.configs['flat/recommended'],
     {
       languageOptions: {
         globals: { ...globals.browser, ...globals.node },
       },
     },
     {
       files: ['**/*.svelte'],
       languageOptions: { parserOptions: { parser: ts.parser } },
     },
     { ignores: ['dist/', 'playwright-report/', 'test-results/', 'coverage/'] },
   ];
   ```

5. Add scripts in `package.json`:
   ```json
   "format": "prettier --write .",
   "format:check": "prettier --check .",
   "lint": "eslint ."
   ```

6. Add a `lint` job to `.github/workflows/ci.yml` alongside `typecheck` / `unit` / `e2e`:
   ```yaml
   lint:
     runs-on: ubuntu-latest
     steps:
       - uses: actions/checkout@v4
       - uses: actions/setup-node@v4
         with: { node-version: 20, cache: npm }
       - run: npm ci
       - run: npm run lint
       - run: npm run format:check
   ```

7. One-shot reformat: `npm run format`. Commit **separately** from any other change so the diff is reviewable.

**Acceptance:**
- `npm run lint` and `npm run format:check` both pass.
- CI runs `lint` job alongside the existing three.
- After running `prettier --write .`, a second `prettier --check .` is a no-op.
- Add the `## Style` section to `CLAUDE.md` (sketched above) once tooling is in.

---

## MID

### S2. Mixed `rem` (app-level) vs `px` (component-level) sizing

**Where:**
- `src/app.css:32,35,43,50` — uses `rem` and `em` for spacing and typography
- All `src/components/*.svelte` `<style>` blocks — use `px` exclusively for padding / font-size / widths

**Problem:** Inconsistent unit choice across the project. Also an a11y issue — browser font-size scaling affects `rem`-based layouts but not `px`-based ones, so users zooming text get app-level scaling but not component-level scaling.

**Fix:** Pick one convention and apply project-wide. Recommended:
- **`rem`** for typography (`font-size`), gaps, padding, margins, and component-relative sizing (e.g. button height).
- **`px`** for hairline borders, box-shadow blur, and stroke widths (where 1px = 1 device pixel matters).

Sweep each component's `<style>` and convert `px` → `rem` (1rem = 16px baseline). Visual diff should be negligible at default browser size.

**Acceptance:**
- No `font-size: …px` in any component (grep).
- Padding / margins on interactive elements use `rem`.
- Manual sanity check at 200% browser zoom — components scale alongside app-level chrome.

---

### S3. Hex literals duplicated as CSS-variable fallbacks

**Where:** Every `*.svelte` `<style>` block — `var(--accent, #7c3aed)`, `var(--btn-bg, #1a1a2e)`, etc.

**Problem:** Duplicated tokens drift silently. Also covered in `maintainability.md` (#6) — flagged here too because consistency is a style concern. `app.css` defines `:root` tokens and is loaded by `main.ts` before mount, so the fallbacks are vestigial.

**Fix:** See `maintainability.md` #6. Either drop fallbacks (`var(--accent)`), or migrate to a `src/styles/tokens.css` imported once. Don't address twice — pick whichever maintainability fix lands first.

**Acceptance:** Grepping `*.svelte` for hex literals returns ~nothing.

---

## LOW

### S4. Module-import extensions inconsistent

**Where:**
- `src/**/*.ts` and `src/**/*.svelte` — use `.js` extension on relative imports (e.g. `from './lib/audio.js'`)
- `src/**/*.test.ts` — no extension (e.g. `from './frequency'`)

**Problem:** `verbatimModuleSyntax: true` makes source files use `.js` (the runtime extension TS emits for `.ts`). Tests omit extensions because Vitest's bundler resolution handles them. Both work, neither is wrong, but the mismatch is jarring.

**Fix:** Pick one. Recommended: keep `.js` in source (required by `verbatimModuleSyntax`), and add it to tests too so the convention is uniform. Or configure `eslint-plugin-import/extensions` to enforce.

**Acceptance:** Grep across `src/**/*.{ts,svelte}` shows the same extension policy in tests as in source.

---

### S5. No `.editorconfig`

**Where:** Repo root.

**Problem:** Without `.editorconfig`, indentation / EOL / final-newline behavior depends on each contributor's editor defaults. Prettier covers most of this when invoked, but `.editorconfig` makes editors do the right thing on save *before* Prettier runs.

**Fix:** Add `.editorconfig`:
```
root = true

[*]
indent_style = space
indent_size = 2
end_of_line = lf
charset = utf-8
trim_trailing_whitespace = true
insert_final_newline = true

[*.md]
trim_trailing_whitespace = false
```

**Acceptance:** File present; editors with EditorConfig support honor it.

---

### S6. `stop.sh` lacks `set -e` and `cd "$(dirname "$0")"` that `start.sh` has

**Where:** `stop.sh:1-2`

**Problem:** Inconsistent shell hygiene between the two entry scripts. Current form is *intentional* — the `||` fallback wants `pkill` failure to be non-fatal — so `set -e` would break it. But the inconsistency reads as oversight.

**Fix (optional):** Normalize without breaking the fallback:
```sh
#!/bin/sh
set -e
cd "$(dirname "$0")"
pkill -f vite >/dev/null 2>&1 && echo "Stopped." || echo "Not running."
```
The `||` short-circuit doesn't trip `set -e` because the failing branch is the lhs of an `||`. Verify locally before committing.

**Acceptance:** `./stop.sh` still prints "Stopped." when Vite is running and "Not running." otherwise.

---

### S7. Trailing-comma usage varies

**Where:** Various — multi-line objects / arrays use trailing commas inconsistently.

**Problem:** Will resolve automatically once S1 (Prettier) lands with default `trailingComma: all`.

**Fix:** No action — handled by S1.

**Acceptance:** Post-S1 `prettier --check .` is clean.

---

## Out of scope (already consistent, don't touch)

- Single quotes for strings (TS + Svelte)
- Semicolons everywhere
- 2-space indent
- `test()` over `it()` in vitest
- Svelte 5 lowercase event attributes (`onclick`, `onpointerdown`) — no legacy `on:` syntax
- Co-located `*.test.ts` files
- PascalCase component filenames, lowercase lib filenames
- No `{@html}` anywhere; `any` only in two annotated test helpers
- Comments are sparse and only mark non-obvious behavior — matches the project's no-comment default

---

## How to use this plan in a future session

1. **Do S1 first.** Run `prettier --write .` as a standalone commit so other diffs stay reviewable.
2. After S1, add the `## Style` section to `CLAUDE.md`.
3. Do S2 and S3 in either order — both are component-CSS sweeps and can be one PR.
4. S4 / S5 / S6 are independent one-line(-ish) changes; bundle or split as convenient.
5. After all items, this file can move to `.reports/code-review/done/`.
