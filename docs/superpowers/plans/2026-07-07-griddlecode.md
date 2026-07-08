# GriddleCode Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A static, browser-only LeetCode clone with six gourmet pancake and french toast problems, solvable in TypeScript or Python 3 with real Accepted / Wrong Answer / TLE / Runtime Error verdicts.

**Architecture:** Vite + React SPA. All judging runs client-side: TypeScript submissions are type-stripped with Sucrase and executed in a Web Worker; Python submissions run in a Pyodide (CPython WASM) Web Worker. Each problem's `cases.json` is the single source of truth, consumed by the browser judge, by vitest (TS reference solutions), and by pytest (Python reference solutions).

**Tech Stack:** Vite 5, React 18, TypeScript 5, react-router-dom 6 (HashRouter), CodeMirror 6 (@uiw/react-codemirror), Sucrase, Pyodide 0.26.4 (CDN), marked, vitest 2, pytest, Playwright.

## Global Constraints

- Spec: `docs/superpowers/specs/2026-07-07-griddlecode-design.md`. This plan implements it fully.
- No em dashes anywhere: not in code, comments, UI copy, problem statements, or commit messages. Use commas, colons, or periods instead. (Hard user rule.)
- No backend. The site must build to purely static assets.
- Node >= 20 for tooling. Python >= 3.11 for pytest. Pyodide v0.26.4 (CPython 3.12) in the browser, loaded from `https://cdn.jsdelivr.net/pyodide/v0.26.4/full/`.
- Time limits: TypeScript 2000ms, Python 4000ms, per submission (whole case set).
- Verdict copy, exactly: `Accepted`, `Wrong Answer`, `Time Limit Exceeded`, `Runtime Error`.
- localStorage keys: `gc:lang`, `gc:<slug>:<lang>:code`, `gc:<slug>:solved`.
- Problem dirs are `problems/NN-<slug>/` with slugs: `mise-en-place`, `the-perfect-flip-window`, `pain-perdu`, `souffle-pancake-service`, `the-spatula-sort`, `crepes-suzette`.
- All expected answers are integers or arrays of integers. Comparison is deep equality; problem 05 uses a custom checker instead.
- Repo root: `/Users/yee/dev/griddlecode`. Commit after every task with a conventional-commit message ending in `Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>`.
- Python venv for tests lives at `.venv/`; run pytest as `./.venv/bin/pytest -q`.

## File Structure

```
griddlecode/
├── index.html                       # app entry, favicon, font preloads
├── package.json / tsconfig.json / vite.config.ts
├── src/
│   ├── main.tsx                     # ReactDOM bootstrap + HashRouter
│   ├── App.tsx                      # routes: / and /problem/:slug
│   ├── types.ts                     # Problem, Case, Verdict, worker message types
│   ├── problems.ts                  # import.meta.glob loader over problems/
│   ├── storage.ts                   # localStorage helpers (gc: keys)
│   ├── styles.css                   # full visual system (butter/maple palette)
│   ├── judge/
│   │   ├── compare.ts               # deepEqual + float tolerance
│   │   ├── checkers.ts              # slug -> checker registry
│   │   ├── judge.ts                 # runSubmission(): workers, TLE, verdicts
│   │   ├── ts.worker.ts             # Sucrase strip + execute + capture stdout
│   │   ├── tsExec.ts                # pure TS execution harness (unit-testable)
│   │   └── py.worker.ts             # Pyodide load + python harness execution
│   ├── pages/
│   │   ├── ProblemList.tsx
│   │   └── Workspace.tsx
│   └── components/
│       ├── StatementView.tsx        # marked-rendered statement
│       └── VerdictPanel.tsx
├── problems/NN-<slug>/              # statement.md, meta.json, cases.json,
│   │                                # starter.ts, starter.py, solution.ts, solution.py
│   └── 05-the-spatula-sort/checker.ts + checker.py
├── tests/
│   ├── compare.test.ts              # unit tests for compare.ts
│   ├── tsExec.test.ts               # unit tests for the TS exec harness
│   ├── solutions.test.ts            # every TS reference solution vs cases.json
│   ├── checker.test.ts              # problem 05 checker unit tests
│   ├── test_solutions.py            # every Python reference solution vs cases.json
│   └── e2e/smoke.spec.ts            # Playwright: submit known-good code, expect Accepted
└── .github/workflows/ci.yml         # vitest + pytest + build + Playwright + Pages deploy
```

**Interface conventions used throughout (defined in Task 2, `src/types.ts`):**

```ts
export type Language = 'typescript' | 'python'
export type Difficulty = 'Easy' | 'Medium' | 'Hard'

export interface Case { args: unknown[]; expected?: unknown }

export type CompareSpec =
  | { type: 'deepEqual' }
  | { type: 'float'; tolerance: number }
  | { type: 'checker' }

export interface ProblemMeta {
  id: number
  slug: string
  title: string
  difficulty: Difficulty
  pattern: string
  functionName: { typescript: string; python: string }
  timeLimitMs: { typescript: number; python: number }
  compare: CompareSpec
}

export interface Problem {
  meta: ProblemMeta
  statement: string
  starter: { typescript: string; python: string }
  cases: { examples: Case[]; hidden: Case[] }
}

export interface CaseRun { got?: unknown; stdout: string; ms: number; error?: string }

export type WorkerResponse =
  | { type: 'ready' }
  | { type: 'done'; runs: CaseRun[] }
  | { type: 'fatal'; message: string }

export type Verdict =
  | { kind: 'accepted'; ms: number }
  | { kind: 'wrong'; caseIndex: number; args: unknown[]; expected?: unknown; got: unknown; stdout: string; reason?: string }
  | { kind: 'tle' }
  | { kind: 'runtime_error'; message: string }
```

Checker signature: TS `export function check(args: unknown[], got: unknown): { ok: boolean; reason?: string }`. Python mirror `def check(args, got) -> tuple[bool, str]`.

---

### Task 1: Scaffold the app and both test toolchains

**Files:**
- Create: `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `.gitignore`
- Create: `src/main.tsx`, `src/App.tsx`, `src/styles.css` (placeholder)
- Create: `tests/scaffold.test.ts` (temporary), `tests/test_scaffold.py` (temporary)

**Interfaces:**
- Consumes: nothing (first task)
- Produces: working `npm run dev`, `npm test` (vitest), `./.venv/bin/pytest -q`, `npm run build`

- [ ] **Step 1: Write files**

`package.json`:

```json
{
  "name": "griddlecode",
  "private": true,
  "version": "0.1.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc --noEmit && vite build",
    "preview": "vite preview",
    "test": "vitest run",
    "test:py": "./.venv/bin/pytest -q",
    "e2e": "playwright test"
  },
  "dependencies": {
    "@codemirror/lang-javascript": "^6.2.2",
    "@codemirror/lang-python": "^6.1.6",
    "@uiw/react-codemirror": "^4.23.0",
    "marked": "^12.0.2",
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "react-router-dom": "^6.26.0",
    "sucrase": "^3.35.0"
  },
  "devDependencies": {
    "@playwright/test": "^1.46.0",
    "@types/react": "^18.3.3",
    "@types/react-dom": "^18.3.0",
    "@vitejs/plugin-react": "^4.3.1",
    "typescript": "~5.5.4",
    "vite": "^5.4.0",
    "vitest": "^2.0.5"
  }
}
```

`tsconfig.json`:

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2022", "DOM", "DOM.Iterable", "WebWorker"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": false,
    "skipLibCheck": true,
    "types": ["vite/client"],
    "noEmit": true
  },
  "include": ["src", "problems", "tests/*.ts"]
}
```

`vite.config.ts` (the vitest include/exclude matters: without it, vitest's default glob would try to run the Playwright spec in `tests/e2e/` and fail):

```ts
/// <reference types="vitest" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: process.env.GRIDDLE_BASE ?? '/',
  plugins: [react()],
  test: {
    include: ['tests/**/*.test.ts'],
    exclude: ['tests/e2e/**', 'node_modules/**'],
  },
})
```

`index.html`:

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <link rel="icon" href="data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><text y=%22.9em%22 font-size=%2290%22>🥞</text></svg>" />
    <title>GriddleCode</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

`.gitignore`:

```
node_modules/
dist/
.venv/
__pycache__/
.pytest_cache/
playwright-report/
test-results/
```

`src/main.tsx`:

```tsx
import React from 'react'
import ReactDOM from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import App from './App'
import './styles.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <HashRouter>
      <App />
    </HashRouter>
  </React.StrictMode>,
)
```

`src/App.tsx` (placeholder until Task 13):

```tsx
export default function App() {
  return <h1>GriddleCode</h1>
}
```

`src/styles.css` (placeholder until Task 13):

```css
:root { font-family: system-ui, sans-serif; }
```

`tests/scaffold.test.ts` (temporary, deleted in Task 2):

```ts
import { expect, it } from 'vitest'
it('vitest runs', () => { expect(1 + 1).toBe(2) })
```

`tests/test_scaffold.py` (temporary, deleted in Task 3):

```python
def test_pytest_runs():
    assert 1 + 1 == 2
```

- [ ] **Step 2: Install both toolchains**

```bash
cd /Users/yee/dev/griddlecode
npm install
python3 -m venv .venv && ./.venv/bin/pip install pytest
```

Expected: both complete without errors.

- [ ] **Step 3: Verify everything runs**

```bash
npm test          # 1 vitest test passes
npm run test:py   # 1 pytest test passes
npm run build     # tsc + vite build succeed, dist/ produced
```

Expected: all three green.

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "chore: scaffold vite react app, vitest, and pytest toolchains

Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>"
```

---

### Task 2: Shared types and the comparison module

**Files:**
- Create: `src/types.ts` (exact content from "Interface conventions" above)
- Create: `src/judge/compare.ts`
- Create: `tests/compare.test.ts`
- Delete: `tests/scaffold.test.ts`

**Interfaces:**
- Consumes: nothing
- Produces: `compareValues(expected: unknown, got: unknown, spec: CompareSpec): boolean` and everything in `src/types.ts` (used by every later task)

- [ ] **Step 1: Write `src/types.ts`**

Copy the "Interface conventions" block from the plan header verbatim into `src/types.ts`.

- [ ] **Step 2: Write the failing tests**

`tests/compare.test.ts`:

```ts
import { describe, expect, it } from 'vitest'
import { compareValues } from '../src/judge/compare'

describe('compareValues deepEqual', () => {
  const spec = { type: 'deepEqual' } as const
  it('matches primitives', () => {
    expect(compareValues(3, 3, spec)).toBe(true)
    expect(compareValues(3, '3', spec)).toBe(false)
    expect(compareValues(null, null, spec)).toBe(true)
  })
  it('matches nested arrays', () => {
    expect(compareValues([1, [2, 3]], [1, [2, 3]], spec)).toBe(true)
    expect(compareValues([1, 2], [2, 1], spec)).toBe(false)
    expect(compareValues([1, 2], [1, 2, 3], spec)).toBe(false)
  })
  it('matches plain objects key-insensitively to order', () => {
    expect(compareValues({ a: 1, b: 2 }, { b: 2, a: 1 }, spec)).toBe(true)
    expect(compareValues({ a: 1 }, { a: 1, b: 2 }, spec)).toBe(false)
  })
})

describe('compareValues float', () => {
  const spec = { type: 'float', tolerance: 1e-6 } as const
  it('accepts within tolerance, rejects outside', () => {
    expect(compareValues(1.0, 1.0000004, spec)).toBe(true)
    expect(compareValues(1.0, 1.01, spec)).toBe(false)
    expect(compareValues([1.0, 2.0], [1.0000001, 2.0], spec)).toBe(true)
  })
})
```

- [ ] **Step 3: Run to verify failure**

Run: `npx vitest run tests/compare.test.ts`
Expected: FAIL, cannot resolve `../src/judge/compare`.

- [ ] **Step 4: Implement `src/judge/compare.ts`**

```ts
import type { CompareSpec } from '../types'

function deepEqual(a: unknown, b: unknown, tolerance?: number): boolean {
  if (typeof a === 'number' && typeof b === 'number') {
    if (tolerance !== undefined) return Math.abs(a - b) <= tolerance
    return a === b || (Number.isNaN(a) && Number.isNaN(b))
  }
  if (a === b) return true
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false
    return a.every((v, i) => deepEqual(v, b[i], tolerance))
  }
  if (a && b && typeof a === 'object' && typeof b === 'object') {
    const ka = Object.keys(a as object)
    const kb = Object.keys(b as object)
    if (ka.length !== kb.length) return false
    return ka.every((k) =>
      deepEqual((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k], tolerance),
    )
  }
  return false
}

export function compareValues(expected: unknown, got: unknown, spec: CompareSpec): boolean {
  if (spec.type === 'float') return deepEqual(expected, got, spec.tolerance)
  return deepEqual(expected, got)
}
```

- [ ] **Step 5: Run tests, delete scaffold test, commit**

```bash
npx vitest run tests/compare.test.ts   # all pass
rm tests/scaffold.test.ts
npm test                               # still green
git add -A
git commit -m "feat: shared types and deep-equal comparison module

Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>"
```

### Task 3: Reference-solution harnesses + Problem 01 "Mise en Place"

**Files:**
- Create: `tests/solutions.test.ts`, `tests/test_solutions.py`
- Create: `problems/01-mise-en-place/{statement.md,meta.json,cases.json,starter.ts,starter.py,solution.ts,solution.py}`
- Delete: `tests/test_scaffold.py`

**Interfaces:**
- Consumes: `compareValues`, `ProblemMeta`, `Case` from Task 2
- Produces: auto-discovering vitest + pytest harnesses. Every later problem task only adds files under `problems/` and reruns these same harnesses. Also produces the problem-file conventions all later problem tasks copy.

- [ ] **Step 1: Write the harnesses (they fail: no problems exist yet)**

`tests/solutions.test.ts`:

```ts
import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { compareValues } from '../src/judge/compare'
import type { Case, ProblemMeta } from '../src/types'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'problems')
const dirs = fs
  .readdirSync(root)
  .filter((d) => fs.existsSync(path.join(root, d, 'meta.json')))
  .sort()

it('discovers at least one problem', () => {
  expect(dirs.length).toBeGreaterThan(0)
})

for (const dir of dirs) {
  const meta: ProblemMeta = JSON.parse(fs.readFileSync(path.join(root, dir, 'meta.json'), 'utf8'))
  const cases = JSON.parse(fs.readFileSync(path.join(root, dir, 'cases.json'), 'utf8')) as {
    examples: Case[]
    hidden: Case[]
  }
  describe(`${meta.id}. ${meta.title} (TS reference)`, () => {
    it('passes every case', async () => {
      const mod = await import(path.join(root, dir, 'solution.ts'))
      const fn = mod[meta.functionName.typescript] as (...a: unknown[]) => unknown
      expect(fn, `missing export ${meta.functionName.typescript}`).toBeTypeOf('function')
      const checker =
        meta.compare.type === 'checker'
          ? (await import(path.join(root, dir, 'checker.ts'))).check
          : null
      for (const c of [...cases.examples, ...cases.hidden]) {
        const got = fn(...structuredClone(c.args))
        if (checker) {
          const r = checker(c.args, got)
          expect(r.ok, r.reason ?? '').toBe(true)
        } else {
          expect(compareValues(c.expected, got, meta.compare), JSON.stringify(c.args)).toBe(true)
        }
      }
    })
  })
}
```

`tests/test_solutions.py`:

```python
import ast
import importlib.util
import json
import pathlib

import pytest

ROOT = pathlib.Path(__file__).resolve().parent.parent / "problems"
PROBLEM_DIRS = sorted(p for p in ROOT.iterdir() if (p / "meta.json").exists()) if ROOT.exists() else []


def _load(path: pathlib.Path, name: str):
    spec = importlib.util.spec_from_file_location(name, path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def test_discovers_at_least_one_problem():
    assert PROBLEM_DIRS


@pytest.mark.parametrize("pdir", PROBLEM_DIRS, ids=lambda p: p.name)
def test_reference_solution(pdir):
    meta = json.loads((pdir / "meta.json").read_text())
    cases = json.loads((pdir / "cases.json").read_text())
    mod = _load(pdir / "solution.py", "sol_" + pdir.name.replace("-", "_"))
    fn = getattr(mod, meta["functionName"]["python"])
    checker = None
    if meta["compare"]["type"] == "checker":
        checker = _load(pdir / "checker.py", "chk_" + pdir.name.replace("-", "_")).check
    for case in cases["examples"] + cases["hidden"]:
        args = json.loads(json.dumps(case["args"]))
        got = fn(*args)
        if checker:
            ok, reason = checker(case["args"], got)
            assert ok, reason
        else:
            assert got == case["expected"], f"args={case['args']}"


@pytest.mark.parametrize("pdir", PROBLEM_DIRS, ids=lambda p: p.name)
def test_starter_parses(pdir):
    ast.parse((pdir / "starter.py").read_text())
```

- [ ] **Step 2: Run both to verify failure**

```bash
npx vitest run tests/solutions.test.ts   # FAIL: problems/ missing or empty
./.venv/bin/pytest tests/test_solutions.py -q   # FAIL: no problems discovered
```

- [ ] **Step 3: Write Problem 01 files**

`problems/01-mise-en-place/meta.json`:

```json
{
  "id": 1,
  "slug": "mise-en-place",
  "title": "Mise en Place",
  "difficulty": "Easy",
  "pattern": "Hash Map",
  "functionName": { "typescript": "maxBatches", "python": "max_batches" },
  "timeLimitMs": { "typescript": 2000, "python": 4000 },
  "compare": { "type": "deepEqual" }
}
```

`problems/01-mise-en-place/statement.md`:

````markdown
Saturday, 6:40 a.m. The griddle is coming up to temperature and you are mixing
classic buttermilk pancakes, the diner standard done properly: browned butter
instead of melted, buttermilk with live cultures, and both leaveners so the
acid has something to fight.

One batch (serves four) requires, in grams:

| Ingredient | Grams per batch |
| --- | --- |
| AP flour | 240 |
| Cultured buttermilk | 480 |
| Egg (2 large) | 100 |
| Browned butter | 28 |
| Baking powder | 12 |
| Baking soda | 3 |
| Fine sea salt | 6 |
| Sugar | 25 |

You are given `recipe`, a map from ingredient name to grams required per
batch, and `pantry`, a map from ingredient name to grams you have on hand.
Return the maximum number of whole batches you can mix.

If any recipe ingredient is missing from the pantry, or you have less than
one batch's worth of it, the answer for that shortage wins. Partial batches
do not exist in a serious kitchen.

**Example 1:**

```text
Input: recipe = {"ap_flour": 240, "buttermilk": 480, "egg": 100, "brown_butter": 28, "baking_powder": 12, "baking_soda": 3, "salt": 6, "sugar": 25}
       pantry = {"ap_flour": 1000, "buttermilk": 1500, "egg": 450, "brown_butter": 90, "baking_powder": 40, "baking_soda": 11, "salt": 30, "sugar": 100}
Output: 3
Explanation: Buttermilk allows floor(1500 / 480) = 3 batches; nothing else is scarcer.
```

**Example 2:**

```text
Input: recipe = {"ap_flour": 240, "buttermilk": 480, "baking_soda": 3}
       pantry = {"ap_flour": 960, "buttermilk": 960}
Output: 0
Explanation: No baking soda, no lift, no pancakes.
```

**Constraints:**

- `1 <= recipe entries <= 20`
- `1 <= grams per batch <= 10^6`
- `0 <= grams on hand <= 10^9`
- Ingredient names are lowercase snake_case strings.
- The pantry may contain ingredients the recipe does not use.

<details>
<summary>Hint</summary>
The answer is a minimum over one number per recipe ingredient.
</details>

**Follow-up:** Could you support fractional-gram scales (say, saffron for a
tasting-menu pancake) without floating-point bugs?
````

`problems/01-mise-en-place/starter.ts`:

```ts
function maxBatches(recipe: Record<string, number>, pantry: Record<string, number>): number {
  // your mise en place here
  return 0
}
```

`problems/01-mise-en-place/starter.py`:

```python
def max_batches(recipe: dict[str, int], pantry: dict[str, int]) -> int:
    # your mise en place here
    return 0
```

`problems/01-mise-en-place/solution.ts`:

```ts
export function maxBatches(
  recipe: Record<string, number>,
  pantry: Record<string, number>,
): number {
  let batches = Infinity
  for (const [ingredient, grams] of Object.entries(recipe)) {
    const onHand = pantry[ingredient] ?? 0
    batches = Math.min(batches, Math.floor(onHand / grams))
  }
  return Number.isFinite(batches) ? batches : 0
}
```

`problems/01-mise-en-place/solution.py`:

```python
def max_batches(recipe: dict[str, int], pantry: dict[str, int]) -> int:
    batches = None
    for ingredient, grams in recipe.items():
        have = pantry.get(ingredient, 0)
        can_make = have // grams
        batches = can_make if batches is None else min(batches, can_make)
    return batches if batches is not None else 0
```

`problems/01-mise-en-place/cases.json`:

```json
{
  "examples": [
    {
      "args": [
        { "ap_flour": 240, "buttermilk": 480, "egg": 100, "brown_butter": 28, "baking_powder": 12, "baking_soda": 3, "salt": 6, "sugar": 25 },
        { "ap_flour": 1000, "buttermilk": 1500, "egg": 450, "brown_butter": 90, "baking_powder": 40, "baking_soda": 11, "salt": 30, "sugar": 100 }
      ],
      "expected": 3
    },
    {
      "args": [
        { "ap_flour": 240, "buttermilk": 480, "baking_soda": 3 },
        { "ap_flour": 960, "buttermilk": 960 }
      ],
      "expected": 0
    }
  ],
  "hidden": [
    {
      "args": [
        { "ap_flour": 240, "buttermilk": 480, "egg": 100, "brown_butter": 28, "baking_powder": 12, "baking_soda": 3, "salt": 6, "sugar": 25 },
        { "ap_flour": 240, "buttermilk": 480, "egg": 100, "brown_butter": 28, "baking_powder": 12, "baking_soda": 3, "salt": 6, "sugar": 25 }
      ],
      "expected": 1
    },
    {
      "args": [
        { "ap_flour": 240, "buttermilk": 480, "egg": 100 },
        { "ap_flour": 239, "buttermilk": 99999, "egg": 99999 }
      ],
      "expected": 0
    },
    {
      "args": [
        { "flour": 100, "milk": 200 },
        { "flour": 1000, "milk": 1000, "vanilla": 50 }
      ],
      "expected": 5
    },
    {
      "args": [{ "flour": 1 }, { "flour": 1000000 }],
      "expected": 1000000
    },
    {
      "args": [
        { "flour": 100, "salt": 5 },
        { "flour": 500, "salt": 0 }
      ],
      "expected": 0
    },
    {
      "args": [{ "egg": 100 }, { "egg": 950 }],
      "expected": 9
    }
  ]
}
```

- [ ] **Step 4: Run harnesses, verify green, delete scaffold pytest file**

```bash
npx vitest run tests/solutions.test.ts       # 1 problem, passes
./.venv/bin/pytest tests/test_solutions.py -q   # passes
rm tests/test_scaffold.py
npm test && npm run test:py                  # all green
```

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: reference-solution harnesses and problem 01 mise en place

Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>"
```

---

### Task 4: Problem 02 "The Perfect Flip Window"

**Files:**
- Create: `problems/02-the-perfect-flip-window/{statement.md,meta.json,cases.json,starter.ts,starter.py,solution.ts,solution.py}`

**Interfaces:**
- Consumes: harness conventions from Task 3 (no code changes outside `problems/`)
- Produces: problem 02 content passing both harnesses

- [ ] **Step 1: Write the problem files**

`meta.json`:

```json
{
  "id": 2,
  "slug": "the-perfect-flip-window",
  "title": "The Perfect Flip Window",
  "difficulty": "Easy",
  "pattern": "Sliding Window",
  "functionName": { "typescript": "longestFlipWindow", "python": "longest_flip_window" },
  "timeLimitMs": { "typescript": 2000, "python": 4000 },
  "compare": { "type": "deepEqual" }
}
```

`statement.md`:

````markdown
Even browning on a carbon-steel griddle lives in a narrow band. Below 190 C
the batter sets before it colors and you get pale, gummy pancakes. Above
205 C the milk solids in your browned butter scorch and every pancake after
that tastes bitter. Between the two, sugars caramelize, the crumb steams
open, and the edges lace.

Your probe thermometer logs the griddle surface every 30 seconds. Given the
readings `temps` and the inclusive band `[lo, hi]`, return the length of the
longest contiguous run of readings that stay in band. That run is your
service window: the stretch where every pancake that hit the steel came off
perfect.

**Example 1:**

```text
Input: temps = [188, 193, 196, 204, 205, 207, 201], lo = 190, hi = 205
Output: 4
Explanation: Readings 193, 196, 204, 205 stay in band. The 207 spike (someone
cranked the burner) ends the window.
```

**Example 2:**

```text
Input: temps = [212, 215, 178], lo = 190, hi = 205
Output: 0
Explanation: Scorched, scorched, stalled. No window at all.
```

**Constraints:**

- `1 <= temps.length <= 10^5`
- `0 <= temps[i] <= 400`
- `0 <= lo <= hi <= 400`

<details>
<summary>Hint</summary>
One pass. Track the length of the current in-band run and the best run seen.
</details>

**Follow-up:** Suppose you may ignore at most one out-of-band reading (a
draft from the pass-through window). Now what is the longest run?
````

`starter.ts`:

```ts
function longestFlipWindow(temps: number[], lo: number, hi: number): number {
  // find your service window
  return 0
}
```

`starter.py`:

```python
def longest_flip_window(temps: list[int], lo: int, hi: int) -> int:
    # find your service window
    return 0
```

`solution.ts`:

```ts
export function longestFlipWindow(temps: number[], lo: number, hi: number): number {
  let best = 0
  let run = 0
  for (const t of temps) {
    run = t >= lo && t <= hi ? run + 1 : 0
    best = Math.max(best, run)
  }
  return best
}
```

`solution.py`:

```python
def longest_flip_window(temps: list[int], lo: int, hi: int) -> int:
    best = 0
    run = 0
    for t in temps:
        run = run + 1 if lo <= t <= hi else 0
        best = max(best, run)
    return best
```

`cases.json`:

```json
{
  "examples": [
    { "args": [[188, 193, 196, 204, 205, 207, 201], 190, 205], "expected": 4 },
    { "args": [[212, 215, 178], 190, 205], "expected": 0 }
  ],
  "hidden": [
    { "args": [[195, 200, 190, 205], 190, 205], "expected": 4 },
    { "args": [[190], 190, 205], "expected": 1 },
    { "args": [[189, 190, 205, 206, 204], 190, 205], "expected": 2 },
    { "args": [[191, 300, 192, 193, 194, 100, 195, 196], 190, 205], "expected": 3 },
    { "args": [[180, 191, 192, 193, 194, 195, 196, 197], 190, 205], "expected": 7 },
    { "args": [[200, 200, 200], 200, 200], "expected": 3 }
  ]
}
```

- [ ] **Step 2: Run harnesses**

```bash
npm test && npm run test:py
```

Expected: both harnesses now cover problems 01 and 02, all green.

- [ ] **Step 3: Commit**

```bash
git add -A
git commit -m "feat: problem 02 the perfect flip window

Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>"
```

### Task 5: Problem 03 "Pain Perdu"

**Files:**
- Create: `problems/03-pain-perdu/{statement.md,meta.json,cases.json,starter.ts,starter.py,solution.ts,solution.py}`

**Interfaces:**
- Consumes: harness conventions from Task 3
- Produces: problem 03 content passing both harnesses

- [ ] **Step 1: Write the problem files**

`meta.json`:

```json
{
  "id": 3,
  "slug": "pain-perdu",
  "title": "Pain Perdu",
  "difficulty": "Medium",
  "pattern": "Dynamic Programming",
  "functionName": { "typescript": "maxRichness", "python": "max_richness" },
  "timeLimitMs": { "typescript": 2000, "python": 4000 },
  "compare": { "type": "deepEqual" }
}
```

`statement.md`:

````markdown
Pain perdu, "lost bread," is how a French kitchen rescues day-old brioche.
You whisk a custard of 4 egg yolks, 240 ml heavy cream, 60 ml whole milk,
one split vanilla bean, and a splash of Grand Marnier: 420 ml when strained.
Stale bread is the point; the drier the crumb, the more custard it drinks
and the closer the center gets to a set creme brulee.

Each brioche slice `slices[i] = [thickness, staleness, richness]` has a
thickness in millimeters, a staleness score, and a richness score (how good
that slice will taste once griddled in clarified butter). Soaking slice `i`
consumes exactly `ceil(thickness * staleness / 3)` ml of custard. You cannot
partially soak a slice, and custard poured back over used bread is a health
code violation, not a technique.

Given `slices` and `custardMl`, return the maximum total richness you can
plate without running out of custard.

**Example 1:**

```text
Input: slices = [[18,10,9],[22,6,8],[12,4,5],[25,9,10]], custardMl = 420
Output: 32
Explanation: The slices drink 60, 44, 16, and 75 ml. All four together need
195 ml, well within one batch of custard. Soak everything: 9+8+5+10 = 32.
```

**Example 2:**

```text
Input: slices = [[18,10,9],[22,6,8],[12,4,5],[25,9,10]], custardMl = 90
Output: 14
Explanation: With 90 ml left, the best pairing is slice 0 (60 ml, richness 9)
plus slice 2 (16 ml, richness 5). The showpiece 25 mm slice needs 75 ml and
would leave room for nothing but regret.
```

**Constraints:**

- `1 <= slices.length <= 100`
- `1 <= thickness <= 40`, `1 <= staleness <= 10`, `1 <= richness <= 100`
- `0 <= custardMl <= 2000`

<details>
<summary>Hint</summary>
This is 0/1 knapsack: custard is capacity, absorption is weight, richness is
value. One array of size custardMl + 1, iterated from the top.
</details>

**Follow-up:** Return which slices to soak, not just the score.
````

`starter.ts`:

```ts
function maxRichness(slices: number[][], custardMl: number): number {
  // soak wisely
  return 0
}
```

`starter.py`:

```python
def max_richness(slices: list[list[int]], custard_ml: int) -> int:
    # soak wisely
    return 0
```

`solution.ts`:

```ts
export function maxRichness(slices: number[][], custardMl: number): number {
  const dp = new Array<number>(custardMl + 1).fill(0)
  for (const [thickness, staleness, richness] of slices) {
    const absorb = Math.ceil((thickness * staleness) / 3)
    for (let c = custardMl; c >= absorb; c--) {
      dp[c] = Math.max(dp[c], dp[c - absorb] + richness)
    }
  }
  return dp[custardMl]
}
```

`solution.py`:

```python
def max_richness(slices: list[list[int]], custard_ml: int) -> int:
    dp = [0] * (custard_ml + 1)
    for thickness, staleness, richness in slices:
        absorb = (thickness * staleness + 2) // 3
        for c in range(custard_ml, absorb - 1, -1):
            dp[c] = max(dp[c], dp[c - absorb] + richness)
    return dp[custard_ml]
```

`cases.json`:

```json
{
  "examples": [
    { "args": [[[18, 10, 9], [22, 6, 8], [12, 4, 5], [25, 9, 10]], 420], "expected": 32 },
    { "args": [[[18, 10, 9], [22, 6, 8], [12, 4, 5], [25, 9, 10]], 90], "expected": 14 }
  ],
  "hidden": [
    { "args": [[[18, 10, 9]], 0], "expected": 0 },
    { "args": [[[9, 1, 7]], 3], "expected": 7 },
    { "args": [[[10, 1, 4]], 3], "expected": 0 },
    { "args": [[[6, 1, 5], [6, 1, 5], [9, 2, 9]], 8], "expected": 14 },
    {
      "args": [[[15, 4, 8], [21, 5, 9], [9, 10, 6], [30, 3, 7], [12, 2, 3], [18, 6, 10]], 100],
      "expected": 30
    },
    { "args": [[[18, 10, 9], [22, 6, 8]], 5], "expected": 0 }
  ]
}
```

- [ ] **Step 2: Run harnesses**

```bash
npm test && npm run test:py
```

Expected: three problems discovered, all green. If a knapsack case fails, recheck the absorption arithmetic in the case against `ceil(t*s/3)` by hand before touching the solution.

- [ ] **Step 3: Commit**

```bash
git add -A
git commit -m "feat: problem 03 pain perdu knapsack

Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>"
```

---

### Task 6: Problem 04 "Soufflé Pancake Service" (includes spec amendment)

The spec's original signature was `serviceTimes(orders: number[], rings: number, cookMinutes: number)`. With one shared cook time the problem collapses to arithmetic (`(floor(k / rings) + 1) * cookMinutes` for the k-th pancake) and the heap pattern is decorative. Per-pancake cook times keep the heap honest, and the recipe justifies it: soufflé batter deflates as it sits, so later pancakes need longer under the lid.

**Files:**
- Modify: `docs/superpowers/specs/2026-07-07-griddlecode-design.md` (section "4. Soufflé Pancake Service")
- Create: `problems/04-souffle-pancake-service/{statement.md,meta.json,cases.json,starter.ts,starter.py,solution.ts,solution.py}`

**Interfaces:**
- Consumes: harness conventions from Task 3
- Produces: problem 04 content passing both harnesses; amended spec

- [ ] **Step 1: Amend the spec**

In the spec file, replace:

```markdown
- **Task:** brunch orders arrive as counts of pancakes; pancakes start whenever a ring frees up, orders must begin in FIFO order, and an order finishes when its last pancake comes off. Return each order's finish time.
- **Pattern:** min-heap simulation / scheduling.
- **Signatures:** `serviceTimes(orders: number[], rings: number, cookMinutes: number): number[]` / `service_times(orders: list[int], rings: int, cook_minutes: int) -> list[int]`
```

with:

```markdown
- **Task:** brunch orders arrive as lists of per-pancake cook minutes (soufflé batter deflates as it sits, so times vary); pancakes start whenever a ring frees up, in global FIFO order, and an order finishes when its last pancake comes off. Return each order's finish time. (Amended from a single shared cook time, which admits a closed-form answer and defeats the heap pattern.)
- **Pattern:** min-heap simulation / scheduling.
- **Signatures:** `serviceTimes(orders: number[][], rings: number): number[]` / `service_times(orders: list[list[int]], rings: int) -> list[int]`
```

- [ ] **Step 2: Write the problem files**

`meta.json`:

```json
{
  "id": 4,
  "slug": "souffle-pancake-service",
  "title": "Soufflé Pancake Service",
  "difficulty": "Medium",
  "pattern": "Heap / Simulation",
  "functionName": { "typescript": "serviceTimes", "python": "service_times" },
  "timeLimitMs": { "typescript": 2000, "python": 4000 },
  "compare": { "type": "deepEqual" }
}
```

`statement.md`:

````markdown
Japanese soufflé pancakes do not forgive. You whip an aged-egg-white
meringue to stiff peaks, fold it into the yolk base in three additions, and
pipe the batter into buttered ring molds on a griddle barely holding 150 C.
Lid on. Steam does the rest. Take the lid off early and they fall like a
bad alibi.

Your griddle fits `rings` molds at once. The brunch tickets are in
`orders`, where `orders[i]` lists the cook time in minutes of each pancake
on ticket `i`. Times differ because the meringue deflates as the batter
sits: pancakes piped later need longer under the lid.

Service rules, non-negotiable:

- All tickets are on the rail at time 0.
- Pancakes must be started in global FIFO order: every pancake of ticket 0
  in listed order, then ticket 1, and so on.
- A pancake starts the instant a ring frees up and occupies it for exactly
  its listed minutes.
- Ticket `i` goes to the pass when its last pancake comes off.

Return an array where entry `i` is the minute ticket `i` is served.

**Example 1:**

```text
Input: orders = [[6, 6, 7], [6]], rings = 2
Output: [13, 12]
Explanation: Ticket 0's first two pancakes cook 0 to 6 on both rings. Its
third waits, cooks 6 to 13. Ticket 1's pancake takes the other ring at
minute 6 and is done at 12. Table two eats first. Awkward.
```

**Example 2:**

```text
Input: orders = [[3], [4], [5]], rings = 3
Output: [3, 4, 5]
Explanation: Three rings, three pancakes, zero drama.
```

**Constraints:**

- `1 <= orders.length <= 200`
- `1 <= orders[i].length <= 50`
- `1 <= orders[i][j] <= 30`
- `1 <= rings <= 50`

<details>
<summary>Hint</summary>
Keep a min-heap of ring free-up times, seeded with `rings` zeros. Pop for
each pancake in global order, push back start plus cook time.
</details>

**Follow-up:** What changes if a ticket may only start once all its molds
can be piped within the same five-minute window?
````

`starter.ts`:

```ts
function serviceTimes(orders: number[][], rings: number): number[] {
  // run the pass
  return []
}
```

`starter.py`:

```python
def service_times(orders: list[list[int]], rings: int) -> list[int]:
    # run the pass
    return []
```

`solution.ts`:

```ts
class MinHeap {
  private a: number[] = []
  push(v: number): void {
    const a = this.a
    a.push(v)
    let i = a.length - 1
    while (i > 0) {
      const p = (i - 1) >> 1
      if (a[p] <= a[i]) break
      ;[a[p], a[i]] = [a[i], a[p]]
      i = p
    }
  }
  pop(): number {
    const a = this.a
    const top = a[0]
    const last = a.pop()!
    if (a.length > 0) {
      a[0] = last
      let i = 0
      for (;;) {
        const l = 2 * i + 1
        const r = l + 1
        let m = i
        if (l < a.length && a[l] < a[m]) m = l
        if (r < a.length && a[r] < a[m]) m = r
        if (m === i) break
        ;[a[m], a[i]] = [a[i], a[m]]
        i = m
      }
    }
    return top
  }
}

export function serviceTimes(orders: number[][], rings: number): number[] {
  const heap = new MinHeap()
  for (let i = 0; i < rings; i++) heap.push(0)
  const served: number[] = []
  for (const ticket of orders) {
    let done = 0
    for (const minutes of ticket) {
      const start = heap.pop()
      const off = start + minutes
      heap.push(off)
      done = Math.max(done, off)
    }
    served.push(done)
  }
  return served
}
```

`solution.py`:

```python
import heapq


def service_times(orders: list[list[int]], rings: int) -> list[int]:
    free = [0] * rings
    heapq.heapify(free)
    served = []
    for ticket in orders:
        done = 0
        for minutes in ticket:
            start = heapq.heappop(free)
            off = start + minutes
            heapq.heappush(free, off)
            done = max(done, off)
        served.append(done)
    return served
```

`cases.json`:

```json
{
  "examples": [
    { "args": [[[6, 6, 7], [6]], 2], "expected": [13, 12] },
    { "args": [[[3], [4], [5]], 3], "expected": [3, 4, 5] }
  ],
  "hidden": [
    { "args": [[[2, 3], [1]], 1], "expected": [5, 6] },
    { "args": [[[10], [1, 1]], 2], "expected": [10, 2] },
    { "args": [[[5, 5]], 8], "expected": [5] },
    { "args": [[[4, 2, 7], [3, 3], [1]], 2], "expected": [9, 10, 10] },
    { "args": [[[1, 2, 3, 4]], 1], "expected": [10] },
    { "args": [[[6, 6, 6, 6], [2]], 3], "expected": [12, 8] }
  ]
}
```

- [ ] **Step 3: Run harnesses**

```bash
npm test && npm run test:py
```

Expected: four problems discovered, all green. The `[[10],[1,1]]` case must return `[10, 2]`: order finish times are not monotonic and that is intentional.

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "feat: problem 04 souffle pancake service, amend spec signature

Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>"
```

### Task 7: Problem 05 "The Spatula Sort" with custom checkers

**Files:**
- Create: `problems/05-the-spatula-sort/{statement.md,meta.json,cases.json,starter.ts,starter.py,solution.ts,solution.py,checker.ts,checker.py}`
- Create: `tests/checker.test.ts`

**Interfaces:**
- Consumes: harness conventions from Task 3 (harnesses already route `compare.type === 'checker'` to `checker.ts` / `checker.py`)
- Produces: `check(args, got)` in TS (`{ ok, reason? }`) and Python (`(ok, reason)` tuple), consumed by both harnesses now and by `src/judge/checkers.ts` in Task 12

- [ ] **Step 1: Write the failing checker tests**

`tests/checker.test.ts`:

```ts
import { describe, expect, it } from 'vitest'
import { check } from '../problems/05-the-spatula-sort/checker'

describe('spatula sort checker', () => {
  it('accepts a valid flip sequence', () => {
    expect(check([[3, 1, 2]], [3, 2]).ok).toBe(true)
  })
  it('accepts an empty sequence on an already sorted stack', () => {
    expect(check([[1, 2, 3]], []).ok).toBe(true)
  })
  it('rejects a sequence that leaves the stack unsorted', () => {
    const r = check([[3, 1, 2]], [2])
    expect(r.ok).toBe(false)
    expect(r.reason).toContain('not sorted')
  })
  it('rejects flip budget overruns', () => {
    const r = check([[2, 1]], [2, 2, 2, 2, 2])
    expect(r.ok).toBe(false)
    expect(r.reason).toContain('budget')
  })
  it('rejects illegal flip sizes', () => {
    expect(check([[2, 1]], [3]).ok).toBe(false)
    expect(check([[2, 1]], [0]).ok).toBe(false)
  })
  it('rejects non-array returns', () => {
    expect(check([[2, 1]], 'flip it').ok).toBe(false)
  })
})
```

- [ ] **Step 2: Run to verify failure**

Run: `npx vitest run tests/checker.test.ts`
Expected: FAIL, cannot resolve checker module.

- [ ] **Step 3: Write the problem files**

`meta.json`:

```json
{
  "id": 5,
  "slug": "the-spatula-sort",
  "title": "The Spatula Sort",
  "difficulty": "Hard",
  "pattern": "Constructive / Custom Judge",
  "functionName": { "typescript": "spatulaSort", "python": "spatula_sort" },
  "timeLimitMs": { "typescript": 2000, "python": 4000 },
  "compare": { "type": "checker" }
}
```

`statement.md`:

````markdown
The runner tripped. The tower of pancakes for table six survived, but it
landed shuffled, and at this restaurant a stack is plated strictly smallest
on top to largest on bottom, edges aligned, like tree rings.

You hold one offset spatula. The only legal move is to slide it under the
top `j` pancakes and flip that entire block over in place. That is a prefix
reversal, the same move Bill Gates and Christos Papadimitriou once proved
bounds for in a real published paper, because computer science has always
been at least ten percent breakfast.

`diameters[i]` is the diameter of the pancake at depth `i` from the top.
All diameters are distinct. Return any sequence of flip sizes that leaves
the stack sorted smallest to largest from the top, using at most
`2 * diameters.length` flips. A flip of size `j` reverses the first `j`
entries.

This problem is scored by a judge that replays your flips. Any valid
sequence within the budget is Accepted; you do not need to match the sample
output.

**Example 1:**

```text
Input: diameters = [3, 1, 2]
Output: [3, 2]
Explanation: Flip 3: [3,1,2] becomes [2,1,3]. Flip 2: [2,1,3] becomes
[1,2,3]. Sorted, two flips, budget was six. Other answers are Accepted too.
```

**Example 2:**

```text
Input: diameters = [1, 2, 3, 4]
Output: []
Explanation: The runner tripped considerately. Touch nothing.
```

**Constraints:**

- `1 <= diameters.length <= 500`
- `1 <= diameters[i] <= 10^4`, all distinct
- Your sequence length must be at most `2 * diameters.length`; each flip size `j` must satisfy `1 <= j <= diameters.length`.

<details>
<summary>Hint</summary>
Settle the largest unsorted pancake each round: one flip brings it to the
top, a second flip sends it to the bottom of the unsorted region. Two flips
per pancake stays inside the budget.
</details>

**Follow-up:** The minimum number of flips for a worst-case stack (the
"pancake number") is still an open research problem. Sleep well.
````

`starter.ts`:

```ts
function spatulaSort(diameters: number[]): number[] {
  // rebuild the tower
  return []
}
```

`starter.py`:

```python
def spatula_sort(diameters: list[int]) -> list[int]:
    # rebuild the tower
    return []
```

`solution.ts`:

```ts
export function spatulaSort(diameters: number[]): number[] {
  const stack = diameters.slice()
  const flips: number[] = []
  const flip = (j: number): void => {
    const head = stack.slice(0, j).reverse()
    for (let i = 0; i < j; i++) stack[i] = head[i]
    flips.push(j)
  }
  for (let m = stack.length; m >= 2; m--) {
    let maxIdx = 0
    for (let i = 1; i < m; i++) if (stack[i] > stack[maxIdx]) maxIdx = i
    if (maxIdx === m - 1) continue
    if (maxIdx > 0) flip(maxIdx + 1)
    flip(m)
  }
  return flips
}
```

`solution.py`:

```python
def spatula_sort(diameters: list[int]) -> list[int]:
    stack = list(diameters)
    flips = []

    def flip(j: int) -> None:
        stack[:j] = reversed(stack[:j])
        flips.append(j)

    for m in range(len(stack), 1, -1):
        max_idx = max(range(m), key=lambda i: stack[i])
        if max_idx == m - 1:
            continue
        if max_idx > 0:
            flip(max_idx + 1)
        flip(m)
    return flips
```

`checker.ts`:

```ts
export function check(args: unknown[], got: unknown): { ok: boolean; reason?: string } {
  const diameters = args[0] as number[]
  const n = diameters.length
  if (!Array.isArray(got)) {
    return { ok: false, reason: 'Return an array of flip sizes.' }
  }
  if (got.length > 2 * n) {
    return { ok: false, reason: `Used ${got.length} flips; the budget is ${2 * n}.` }
  }
  let stack = diameters.slice()
  for (const j of got) {
    if (!Number.isInteger(j) || j < 1 || j > n) {
      return { ok: false, reason: `Illegal flip size ${String(j)}.` }
    }
    stack = stack.slice(0, j).reverse().concat(stack.slice(j))
  }
  for (let i = 1; i < n; i++) {
    if (stack[i - 1] >= stack[i]) {
      return { ok: false, reason: `Stack is not sorted after your flips: [${stack.join(', ')}].` }
    }
  }
  return { ok: true }
}
```

`checker.py`:

```python
def check(args, got):
    diameters = args[0]
    n = len(diameters)
    if not isinstance(got, list):
        return False, "Return a list of flip sizes."
    if len(got) > 2 * n:
        return False, f"Used {len(got)} flips; the budget is {2 * n}."
    stack = list(diameters)
    for j in got:
        if not isinstance(j, int) or j < 1 or j > n:
            return False, f"Illegal flip size {j}."
        stack[:j] = reversed(stack[:j])
    for i in range(1, n):
        if stack[i - 1] >= stack[i]:
            return False, f"Stack is not sorted after your flips: {stack}."
    return True, ""
```

`cases.json` (note: no `expected` fields; the checker judges):

```json
{
  "examples": [
    { "args": [[3, 1, 2]] },
    { "args": [[1, 2, 3, 4]] }
  ],
  "hidden": [
    { "args": [[2, 1]] },
    { "args": [[1]] },
    { "args": [[5, 3, 1, 4, 2]] },
    { "args": [[4, 3, 2, 1]] },
    { "args": [[7, 2, 6, 3, 5, 1, 4]] },
    { "args": [[6, 5, 4, 3, 2, 1]] },
    { "args": [[12, 3, 9, 14, 1, 8, 2, 11, 5, 10, 4, 13, 6, 7]] }
  ]
}
```

- [ ] **Step 4: Run everything**

```bash
npx vitest run tests/checker.test.ts   # checker unit tests pass
npm test && npm run test:py            # five problems, all green
```

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: problem 05 the spatula sort with custom checkers

Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>"
```

---

### Task 8: Problem 06 "Crêpes Suzette, Table for Twelve"

**Files:**
- Create: `problems/06-crepes-suzette/{statement.md,meta.json,cases.json,starter.ts,starter.py,solution.ts,solution.py}`

**Interfaces:**
- Consumes: harness conventions from Task 3
- Produces: problem 06 content passing both harnesses (content is now complete: 6 problems)

- [ ] **Step 1: Write the problem files**

`meta.json`:

```json
{
  "id": 6,
  "slug": "crepes-suzette",
  "title": "Crêpes Suzette, Table for Twelve",
  "difficulty": "Hard",
  "pattern": "Binary Search on Answer",
  "functionName": { "typescript": "minHoldTime", "python": "min_hold_time" },
  "timeLimitMs": { "typescript": 2000, "python": 4000 },
  "compare": { "type": "deepEqual" }
}
```

`statement.md`:

````markdown
Crêpes Suzette is tableside theater. The beurre Suzette: 170 g butter, 85 g
sugar cooked to a pale caramel, the juice and zest of three oranges, 60 ml
Grand Marnier, mounted into a glossy emulsion in the copper pan. Then the
gueridon cart rolls into the dining room and you flambé at the table,
because the guests did not dress up to watch nothing.

Physics is the enemy. A mounted beurre Suzette is an emulsion on borrowed
time: hold it too long over the burner and it breaks into a sad orange
slick. Tonight the cart visits the tables strictly in order, `tables[i]`
being the minutes of tableside service table `i` demands (crepe folding,
flaming, applause). You have `pans` copper pans of finished sauce. Each pan
must serve a consecutive run of tables and survive that entire run.

Return the minimum hold time your sauce must endure: the smallest possible
value of the largest per-pan total, over all ways to split the table
sequence into at most `pans` consecutive runs. If the number you return is
more than 8 minutes, mount the sauce with more cold butter and pray.

**Example 1:**

```text
Input: tables = [7, 2, 5, 10, 8], pans = 2
Output: 18
Explanation: Split [7,2,5] and [10,8]. The worst pan holds 18 minutes.
Every other split is crueler to the sauce.
```

**Example 2:**

```text
Input: tables = [3, 1, 2, 2, 1, 2], pans = 3
Output: 4
Explanation: [3,1], [2,2], [1,2] keeps every pan at 4 minutes. Under the
8-minute break point, service is saved.
```

**Constraints:**

- `1 <= tables.length <= 2000`
- `1 <= tables[i] <= 60`
- `1 <= pans <= tables.length`

<details>
<summary>Hint</summary>
Binary search the answer. For a candidate hold time, greedily pack tables
into a pan until the next table would exceed it; count pans used.
</details>

**Follow-up:** The maitre d' can reorder at most two adjacent tables. Does
that ever help, and can you prove when?
````

`starter.ts`:

```ts
function minHoldTime(tables: number[], pans: number): number {
  // save the emulsion
  return 0
}
```

`starter.py`:

```python
def min_hold_time(tables: list[int], pans: int) -> int:
    # save the emulsion
    return 0
```

`solution.ts`:

```ts
export function minHoldTime(tables: number[], pans: number): number {
  const feasible = (limit: number): boolean => {
    let used = 1
    let current = 0
    for (const t of tables) {
      if (current + t > limit) {
        used += 1
        current = t
        if (used > pans) return false
      } else {
        current += t
      }
    }
    return true
  }
  let lo = Math.max(...tables)
  let hi = tables.reduce((a, b) => a + b, 0)
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    if (feasible(mid)) hi = mid
    else lo = mid + 1
  }
  return lo
}
```

`solution.py`:

```python
def min_hold_time(tables: list[int], pans: int) -> int:
    def feasible(limit: int) -> bool:
        used = 1
        current = 0
        for t in tables:
            if current + t > limit:
                used += 1
                current = t
                if used > pans:
                    return False
            else:
                current += t
        return True

    lo, hi = max(tables), sum(tables)
    while lo < hi:
        mid = (lo + hi) // 2
        if feasible(mid):
            hi = mid
        else:
            lo = mid + 1
    return lo
```

`cases.json`:

```json
{
  "examples": [
    { "args": [[7, 2, 5, 10, 8], 2], "expected": 18 },
    { "args": [[3, 1, 2, 2, 1, 2], 3], "expected": 4 }
  ],
  "hidden": [
    { "args": [[1, 2, 3, 4, 5], 5], "expected": 5 },
    { "args": [[10], 1], "expected": 10 },
    { "args": [[2, 2, 2, 2], 2], "expected": 4 },
    { "args": [[5, 5, 5], 1], "expected": 15 },
    { "args": [[1, 4, 4], 2], "expected": 5 },
    { "args": [[9, 1, 1, 1, 9], 3], "expected": 9 },
    { "args": [[60, 60, 60, 60, 60, 60, 60, 60], 4], "expected": 120 }
  ]
}
```

- [ ] **Step 2: Run harnesses**

```bash
npm test && npm run test:py
```

Expected: six problems discovered, all green.

- [ ] **Step 3: Commit**

```bash
git add -A
git commit -m "feat: problem 06 crepes suzette binary search on answer

Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>"
```

### Task 9: Problem loader (`src/problems.ts`)

**Files:**
- Create: `src/problems.ts`
- Create: `tests/problems.test.ts`

**Interfaces:**
- Consumes: `Problem`, `ProblemMeta`, `Case` from `src/types.ts`; the `problems/` tree
- Produces: `problems: Problem[]` (sorted by id) and `bySlug(slug: string): Problem | undefined`, consumed by both pages and the smoke test

- [ ] **Step 1: Write the failing test**

`tests/problems.test.ts` (vitest runs through Vite, so `import.meta.glob` works here):

```ts
import { describe, expect, it } from 'vitest'
import { bySlug, problems } from '../src/problems'

describe('problem loader', () => {
  it('loads all six problems sorted by id', () => {
    expect(problems.map((p) => p.meta.id)).toEqual([1, 2, 3, 4, 5, 6])
  })
  it('every problem has statement, starters, and cases', () => {
    for (const p of problems) {
      expect(p.statement.length).toBeGreaterThan(100)
      expect(p.starter.typescript).toContain(p.meta.functionName.typescript)
      expect(p.starter.python).toContain(p.meta.functionName.python)
      expect(p.cases.examples.length).toBeGreaterThan(0)
      expect(p.cases.hidden.length).toBeGreaterThan(0)
    }
  })
  it('bySlug resolves and misses correctly', () => {
    expect(bySlug('pain-perdu')?.meta.id).toBe(3)
    expect(bySlug('bagels')).toBeUndefined()
  })
})
```

- [ ] **Step 2: Run to verify failure**

Run: `npx vitest run tests/problems.test.ts`
Expected: FAIL, cannot resolve `../src/problems`.

- [ ] **Step 3: Implement `src/problems.ts`**

```ts
import type { Case, Problem, ProblemMeta } from './types'

const metas = import.meta.glob('../problems/*/meta.json', {
  eager: true,
  import: 'default',
}) as Record<string, ProblemMeta>
const caseSets = import.meta.glob('../problems/*/cases.json', {
  eager: true,
  import: 'default',
}) as Record<string, { examples: Case[]; hidden: Case[] }>
const statements = import.meta.glob('../problems/*/statement.md', {
  eager: true,
  query: '?raw',
  import: 'default',
}) as Record<string, string>
const startersTs = import.meta.glob('../problems/*/starter.ts', {
  eager: true,
  query: '?raw',
  import: 'default',
}) as Record<string, string>
const startersPy = import.meta.glob('../problems/*/starter.py', {
  eager: true,
  query: '?raw',
  import: 'default',
}) as Record<string, string>

function dirOf(p: string): string {
  return p.slice(0, p.lastIndexOf('/'))
}

export const problems: Problem[] = Object.keys(metas)
  .map((metaPath) => {
    const dir = dirOf(metaPath)
    return {
      meta: metas[metaPath],
      statement: statements[`${dir}/statement.md`],
      starter: {
        typescript: startersTs[`${dir}/starter.ts`],
        python: startersPy[`${dir}/starter.py`],
      },
      cases: caseSets[`${dir}/cases.json`],
    }
  })
  .sort((a, b) => a.meta.id - b.meta.id)

export function bySlug(slug: string): Problem | undefined {
  return problems.find((p) => p.meta.slug === slug)
}
```

- [ ] **Step 4: Run tests and commit**

```bash
npx vitest run tests/problems.test.ts   # passes
npm test                                # everything green
git add -A
git commit -m "feat: problem loader over import.meta.glob

Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>"
```

---

### Task 10: TypeScript execution harness and worker

**Files:**
- Create: `src/judge/tsExec.ts`, `src/judge/ts.worker.ts`
- Create: `tests/tsExec.test.ts`

**Interfaces:**
- Consumes: `Case`, `CaseRun` from `src/types.ts`; `sucrase`
- Produces: `executeTypeScript(code: string, functionName: string, cases: Case[]): { runs: CaseRun[] } | { fatal: string }`; a worker that speaks `WorkerResponse` (posts `{type:'ready'}` on boot, then `{type:'done'|'fatal'}` per request `{ code, functionName, cases }`)

- [ ] **Step 1: Write the failing tests**

`tests/tsExec.test.ts`:

```ts
import { describe, expect, it } from 'vitest'
import { executeTypeScript } from '../src/judge/tsExec'

describe('executeTypeScript', () => {
  it('runs a plain typed function against cases', () => {
    const r = executeTypeScript(
      'function add(a: number, b: number): number { return a + b }',
      'add',
      [{ args: [2, 3], expected: 5 }, { args: [10, 1], expected: 11 }],
    )
    expect('runs' in r && r.runs.map((x) => x.got)).toEqual([5, 11])
  })
  it('runs an exported function (reference solutions are pasteable)', () => {
    const r = executeTypeScript(
      'export function twice(n: number): number { return n * 2 }',
      'twice',
      [{ args: [21] }],
    )
    expect('runs' in r && r.runs[0].got).toBe(42)
  })
  it('captures console.log per case', () => {
    const r = executeTypeScript(
      'function f(n: number): number { console.log("flip", n); return n }',
      'f',
      [{ args: [1] }],
    )
    expect('runs' in r && r.runs[0].stdout).toBe('flip 1')
  })
  it('reports a runtime error on the failing case only', () => {
    const r = executeTypeScript(
      'function f(n: number): number { if (n === 2) throw new Error("burnt"); return n }',
      'f',
      [{ args: [1] }, { args: [2] }],
    )
    if (!('runs' in r)) throw new Error('expected runs')
    expect(r.runs[0].error).toBeUndefined()
    expect(r.runs[1].error).toContain('burnt')
  })
  it('is fatal on syntax errors', () => {
    const r = executeTypeScript('function f(: {', 'f', [])
    expect('fatal' in r).toBe(true)
  })
  it('is fatal when the function is missing', () => {
    const r = executeTypeScript('const x = 1', 'cook', [])
    expect('fatal' in r && r.fatal).toContain('cook')
  })
  it('does not let one case mutate the next (args are cloned)', () => {
    const r = executeTypeScript(
      'function f(a: number[]): number { a.push(99); return a.length }',
      'f',
      [{ args: [[1]] }, { args: [[1]] }],
    )
    expect('runs' in r && r.runs.map((x) => x.got)).toEqual([2, 2])
  })
})
```

- [ ] **Step 2: Run to verify failure**

Run: `npx vitest run tests/tsExec.test.ts`
Expected: FAIL, cannot resolve `../src/judge/tsExec`.

- [ ] **Step 3: Implement `src/judge/tsExec.ts`**

```ts
import { transform } from 'sucrase'
import type { Case, CaseRun } from '../types'

export function executeTypeScript(
  code: string,
  functionName: string,
  cases: Case[],
): { runs: CaseRun[] } | { fatal: string } {
  let js: string
  try {
    js = transform(code, { transforms: ['typescript', 'imports'] }).code
  } catch (e) {
    return { fatal: `Syntax error: ${(e as Error).message}` }
  }
  let fn: unknown
  try {
    const exportsObj: Record<string, unknown> = {}
    const moduleObj = { exports: exportsObj }
    const factory = new Function(
      'exports',
      'module',
      `${js}
;try { return typeof ${functionName} !== 'undefined' ? ${functionName} : (module.exports.${functionName} ?? exports.${functionName}) } catch (e) { return undefined }`,
    )
    fn = factory(exportsObj, moduleObj)
  } catch (e) {
    return { fatal: (e as Error).message }
  }
  if (typeof fn !== 'function') {
    return { fatal: `Define a function named ${functionName}.` }
  }
  const runs: CaseRun[] = []
  for (const c of cases) {
    const logs: string[] = []
    const original = console.log
    console.log = (...a: unknown[]) => {
      logs.push(a.map((x) => (typeof x === 'string' ? x : JSON.stringify(x))).join(' '))
    }
    const t0 = performance.now()
    try {
      let got = (fn as (...args: unknown[]) => unknown)(...structuredClone(c.args))
      try {
        got = got === undefined ? undefined : JSON.parse(JSON.stringify(got))
      } catch {
        got = String(got)
      }
      runs.push({ got, stdout: logs.join('\n'), ms: performance.now() - t0 })
    } catch (e) {
      runs.push({
        stdout: logs.join('\n'),
        ms: performance.now() - t0,
        error: (e as Error).stack ?? String(e),
      })
    } finally {
      console.log = original
    }
  }
  return { runs }
}
```

- [ ] **Step 4: Implement `src/judge/ts.worker.ts`**

```ts
import type { Case } from '../types'
import { executeTypeScript } from './tsExec'

self.onmessage = (e: MessageEvent<{ code: string; functionName: string; cases: Case[] }>) => {
  const { code, functionName, cases } = e.data
  const result = executeTypeScript(code, functionName, cases)
  if ('fatal' in result) {
    self.postMessage({ type: 'fatal', message: result.fatal })
  } else {
    self.postMessage({ type: 'done', runs: result.runs })
  }
}

self.postMessage({ type: 'ready' })
```

- [ ] **Step 5: Run tests and commit**

```bash
npx vitest run tests/tsExec.test.ts   # all pass
npm test                              # everything green
git add -A
git commit -m "feat: typescript execution harness and judge worker

Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>"
```

---

### Task 11: Python harness and Pyodide worker

The Python harness lives in its own file so the exact code the browser runs is also exercised by pytest in real CPython.

**Files:**
- Create: `src/judge/harness.py`, `src/judge/py.worker.ts`
- Create: `tests/test_py_harness.py`

**Interfaces:**
- Consumes: `Case` from `src/types.ts`; Pyodide 0.26.4 from CDN
- Produces: a worker with the same protocol as Task 10 (`ready`, then `done`/`fatal` per `{ code, functionName, cases }`); `__run(user_code, function_name, cases_json) -> str` inside the harness

- [ ] **Step 1: Write the failing pytest**

`tests/test_py_harness.py`:

```python
import json
import pathlib

HARNESS_PATH = pathlib.Path(__file__).resolve().parent.parent / "src" / "judge" / "harness.py"
ns: dict = {}
exec(compile(HARNESS_PATH.read_text(), str(HARNESS_PATH), "exec"), ns)
run = ns["__run"]


def test_runs_cases_and_captures_stdout():
    code = "def add(a, b):\n    print('mixing')\n    return a + b"
    out = json.loads(run(code, "add", json.dumps([{"args": [2, 3]}])))
    assert out["runs"][0]["got"] == 5
    assert out["runs"][0]["stdout"] == "mixing"
    assert out["runs"][0]["ms"] >= 0


def test_fatal_when_function_missing():
    out = json.loads(run("x = 1", "cook", "[]"))
    assert "cook" in out["fatal"]


def test_fatal_on_syntax_error():
    out = json.loads(run("def broken(:", "broken", "[]"))
    assert "fatal" in out


def test_error_recorded_per_case():
    code = "def boom(a):\n    raise ValueError('burnt')"
    out = json.loads(run(code, "boom", json.dumps([{"args": [1]}])))
    assert "burnt" in out["runs"][0]["error"]


def test_unserializable_return_becomes_repr():
    code = "def weird(a):\n    return {1, 2}"
    out = json.loads(run(code, "weird", json.dumps([{"args": [0]}])))
    assert isinstance(out["runs"][0]["got"], str)
```

- [ ] **Step 2: Run to verify failure**

Run: `./.venv/bin/pytest tests/test_py_harness.py -q`
Expected: FAIL, harness.py does not exist.

- [ ] **Step 3: Implement `src/judge/harness.py`**

```python
import io
import json
import sys
import time
import traceback


def __run(user_code, function_name, cases_json):
    ns = {}
    try:
        exec(compile(user_code, "<solution>", "exec"), ns)
    except Exception:
        return json.dumps({"fatal": traceback.format_exc(limit=3)})
    fn = ns.get(function_name)
    if not callable(fn):
        return json.dumps({"fatal": f"Define a function named {function_name}."})
    runs = []
    for case in json.loads(cases_json):
        buf = io.StringIO()
        old = sys.stdout
        sys.stdout = buf
        t0 = time.perf_counter()
        try:
            got = fn(*case["args"])
            ms = (time.perf_counter() - t0) * 1000
            runs.append({"got": got, "stdout": buf.getvalue().rstrip("\n"), "ms": ms})
        except Exception:
            ms = (time.perf_counter() - t0) * 1000
            runs.append(
                {
                    "stdout": buf.getvalue().rstrip("\n"),
                    "ms": ms,
                    "error": traceback.format_exc(limit=3),
                }
            )
        finally:
            sys.stdout = old
    try:
        return json.dumps({"runs": runs})
    except TypeError:
        for r in runs:
            if "got" in r:
                try:
                    json.dumps(r["got"])
                except TypeError:
                    r["got"] = repr(r["got"])
        return json.dumps({"runs": runs})
```

Note: the name `__run` gets no class-based name mangling at module level, and `exec` into a plain dict keeps user code away from the harness namespace.

- [ ] **Step 4: Run pytest, then implement `src/judge/py.worker.ts`**

Run: `./.venv/bin/pytest tests/test_py_harness.py -q`
Expected: PASS (5 tests).

`src/judge/py.worker.ts`:

```ts
import type { Case } from '../types'
import HARNESS from './harness.py?raw'

const PYODIDE_INDEX = 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/'

let pyodidePromise: Promise<any> | null = null

async function boot(): Promise<any> {
  const mod = await import(/* @vite-ignore */ `${PYODIDE_INDEX}pyodide.mjs`)
  const py = await mod.loadPyodide({ indexURL: PYODIDE_INDEX })
  py.runPython(HARNESS)
  return py
}

self.onmessage = async (
  e: MessageEvent<{ code: string; functionName: string; cases: Case[] }>,
) => {
  try {
    pyodidePromise ??= boot()
    const py = await pyodidePromise
    const run = py.globals.get('__run')
    const out: string = run(e.data.code, e.data.functionName, JSON.stringify(e.data.cases))
    run.destroy?.()
    const parsed = JSON.parse(out)
    if (parsed.fatal) {
      self.postMessage({ type: 'fatal', message: parsed.fatal })
    } else {
      self.postMessage({ type: 'done', runs: parsed.runs })
    }
  } catch (err) {
    self.postMessage({ type: 'fatal', message: (err as Error).message })
  }
}

;(async () => {
  pyodidePromise = boot()
  await pyodidePromise
  self.postMessage({ type: 'ready' })
})()
```

The worker is not unit-tested (it needs network and WASM); the Playwright smoke test in Task 15 covers it end to end. Everything with logic in it lives in `harness.py`, which pytest just proved.

- [ ] **Step 5: Verify types still check, commit**

```bash
npm run build     # tsc accepts the ?raw import via vite/client types
npm run test:py   # green
git add -A
git commit -m "feat: python judge harness and pyodide worker

Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>"
```

---

### Task 12: Judge orchestration (`runSubmission`, TLE, verdicts, checkers)

**Files:**
- Create: `src/judge/checkers.ts`, `src/judge/judge.ts`
- Create: `tests/verdict.test.ts`

**Interfaces:**
- Consumes: workers from Tasks 10 and 11; `compareValues`; `checkers`; types
- Produces:
  - `assembleVerdict(cases: Case[], runs: CaseRun[], meta: ProblemMeta): Verdict` (pure, unit-tested)
  - `runSubmission(opts: { language: Language; code: string; problem: Problem; caseSet: 'examples' | 'all' }): Promise<{ verdict: Verdict; runs: CaseRun[] }>`
  - `warmPython(): void` (Workspace calls it on mount so Pyodide downloads while the player reads)

- [ ] **Step 1: Write the failing verdict tests**

`tests/verdict.test.ts`:

```ts
import { describe, expect, it } from 'vitest'
import { assembleVerdict } from '../src/judge/judge'
import type { ProblemMeta } from '../src/types'

const meta = (over: Partial<ProblemMeta> = {}): ProblemMeta => ({
  id: 1,
  slug: 'mise-en-place',
  title: 'Mise en Place',
  difficulty: 'Easy',
  pattern: 'Hash Map',
  functionName: { typescript: 'f', python: 'f' },
  timeLimitMs: { typescript: 2000, python: 4000 },
  compare: { type: 'deepEqual' },
  ...over,
})

describe('assembleVerdict', () => {
  it('accepts when every case matches', () => {
    const v = assembleVerdict(
      [{ args: [1], expected: 2 }, { args: [2], expected: 4 }],
      [{ got: 2, stdout: '', ms: 1 }, { got: 4, stdout: '', ms: 2 }],
      meta(),
    )
    expect(v).toEqual({ kind: 'accepted', ms: 3 })
  })
  it('reports the first wrong case with expected, got, and stdout', () => {
    const v = assembleVerdict(
      [{ args: [1], expected: 2 }, { args: [2], expected: 4 }],
      [{ got: 2, stdout: '', ms: 1 }, { got: 5, stdout: 'whisking', ms: 1 }],
      meta(),
    )
    expect(v.kind).toBe('wrong')
    if (v.kind === 'wrong') {
      expect(v.caseIndex).toBe(1)
      expect(v.expected).toBe(4)
      expect(v.got).toBe(5)
      expect(v.stdout).toBe('whisking')
    }
  })
  it('reports a runtime error over later comparisons', () => {
    const v = assembleVerdict(
      [{ args: [1], expected: 2 }],
      [{ stdout: '', ms: 1, error: 'ValueError: burnt' }],
      meta(),
    )
    expect(v.kind).toBe('runtime_error')
  })
  it('routes checker problems through the checker', () => {
    const m = meta({ slug: 'the-spatula-sort', compare: { type: 'checker' } })
    const good = assembleVerdict([{ args: [[3, 1, 2]] }], [{ got: [3, 2], stdout: '', ms: 1 }], m)
    expect(good.kind).toBe('accepted')
    const bad = assembleVerdict([{ args: [[3, 1, 2]] }], [{ got: [2], stdout: '', ms: 1 }], m)
    expect(bad.kind).toBe('wrong')
    if (bad.kind === 'wrong') expect(bad.reason).toContain('not sorted')
  })
})
```

- [ ] **Step 2: Run to verify failure**

Run: `npx vitest run tests/verdict.test.ts`
Expected: FAIL, cannot resolve `../src/judge/judge`.

- [ ] **Step 3: Implement `src/judge/checkers.ts` and `src/judge/judge.ts`**

`src/judge/checkers.ts`:

```ts
import { check as theSpatulaSort } from '../../problems/05-the-spatula-sort/checker'

export const checkers: Record<
  string,
  (args: unknown[], got: unknown) => { ok: boolean; reason?: string }
> = {
  'the-spatula-sort': theSpatulaSort,
}
```

`src/judge/judge.ts`:

```ts
import type { Case, CaseRun, Language, Problem, ProblemMeta, Verdict, WorkerResponse } from '../types'
import { checkers } from './checkers'
import { compareValues } from './compare'

export function assembleVerdict(cases: Case[], runs: CaseRun[], meta: ProblemMeta): Verdict {
  const checker = meta.compare.type === 'checker' ? checkers[meta.slug] : null
  let totalMs = 0
  for (let i = 0; i < cases.length; i++) {
    const run = runs[i]
    if (!run) return { kind: 'runtime_error', message: 'The judge lost a case result.' }
    totalMs += run.ms
    if (run.error) return { kind: 'runtime_error', message: run.error }
    if (checker) {
      const r = checker(cases[i].args, run.got)
      if (!r.ok) {
        return {
          kind: 'wrong',
          caseIndex: i,
          args: cases[i].args,
          got: run.got,
          stdout: run.stdout,
          reason: r.reason,
        }
      }
    } else if (!compareValues(cases[i].expected, run.got, meta.compare)) {
      return {
        kind: 'wrong',
        caseIndex: i,
        args: cases[i].args,
        expected: cases[i].expected,
        got: run.got,
        stdout: run.stdout,
      }
    }
  }
  return { kind: 'accepted', ms: Math.round(totalMs) }
}

let pyWorker: Worker | null = null
let pyReady: Promise<void> | null = null

function newTsWorker(): Worker {
  return new Worker(new URL('./ts.worker.ts', import.meta.url), { type: 'module' })
}

function newPyWorker(): Worker {
  return new Worker(new URL('./py.worker.ts', import.meta.url), { type: 'module' })
}

function waitReady(worker: Worker): Promise<void> {
  return new Promise((resolve) => {
    const onMsg = (e: MessageEvent<WorkerResponse>) => {
      if (e.data.type === 'ready') {
        worker.removeEventListener('message', onMsg)
        resolve()
      }
    }
    worker.addEventListener('message', onMsg)
  })
}

export function warmPython(): void {
  if (!pyWorker) {
    pyWorker = newPyWorker()
    pyReady = waitReady(pyWorker)
  }
}

async function execute(
  language: Language,
  code: string,
  functionName: string,
  cases: Case[],
  timeLimitMs: number,
): Promise<{ response: WorkerResponse } | { tle: true }> {
  let worker: Worker
  let ephemeral = false
  if (language === 'python') {
    warmPython()
    await pyReady
    worker = pyWorker!
  } else {
    worker = newTsWorker()
    ephemeral = true
    await waitReady(worker)
  }
  return new Promise((resolve) => {
    let settled = false
    const finish = (v: { response: WorkerResponse } | { tle: true }) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      worker.removeEventListener('message', onMsg)
      if (ephemeral) worker.terminate()
      resolve(v)
    }
    const timer = setTimeout(() => {
      worker.terminate()
      if (language === 'python') {
        pyWorker = null
        pyReady = null
        warmPython()
      }
      finish({ tle: true })
    }, timeLimitMs)
    const onMsg = (e: MessageEvent<WorkerResponse>) => {
      if (e.data.type === 'ready') return
      finish({ response: e.data })
    }
    worker.addEventListener('message', onMsg)
    worker.postMessage({ code, functionName, cases })
  })
}

export async function runSubmission(opts: {
  language: Language
  code: string
  problem: Problem
  caseSet: 'examples' | 'all'
}): Promise<{ verdict: Verdict; runs: CaseRun[] }> {
  const { language, code, problem } = opts
  const cases =
    opts.caseSet === 'examples'
      ? problem.cases.examples
      : [...problem.cases.examples, ...problem.cases.hidden]
  const outcome = await execute(
    language,
    code,
    problem.meta.functionName[language],
    cases,
    problem.meta.timeLimitMs[language],
  )
  if ('tle' in outcome) return { verdict: { kind: 'tle' }, runs: [] }
  if (outcome.response.type === 'fatal') {
    return { verdict: { kind: 'runtime_error', message: outcome.response.message }, runs: [] }
  }
  if (outcome.response.type !== 'done') {
    return { verdict: { kind: 'runtime_error', message: 'Unexpected judge response.' }, runs: [] }
  }
  const runs = outcome.response.runs
  return { verdict: assembleVerdict(cases, runs, problem.meta), runs }
}
```

After a Python TLE the old Pyodide worker is dead and a fresh one begins booting immediately; the Workspace UI (Task 14) shows its "reheating the griddle" notice whenever a Python run waits on readiness.

- [ ] **Step 4: Run tests and commit**

```bash
npx vitest run tests/verdict.test.ts   # passes
npm test && npm run build              # everything green, types check
git add -A
git commit -m "feat: judge orchestration with tle handling and custom checkers

Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>"
```

### Task 13: App shell, storage, problem list, and the visual system

**Files:**
- Create: `src/storage.ts`
- Modify: `src/App.tsx` (replace placeholder), `src/styles.css` (replace placeholder)
- Create: `src/pages/ProblemList.tsx`
- Create: `src/pages/Workspace.tsx` (placeholder that Task 14 replaces)

**Interfaces:**
- Consumes: `problems` from Task 9
- Produces: `storage.ts` API: `loadLang(): Language`, `saveLang(lang)`, `loadDraft(slug, lang): string | null`, `saveDraft(slug, lang, code)`, `clearDraft(slug, lang)`, `isSolved(slug): boolean`, `markSolved(slug)`. CSS class names Task 14 uses: `page`, `masthead`, `chip`, `chip-easy|chip-medium|chip-hard`, `workspace`, `panel`, `tabs`, `btn`, `btn-primary`, `verdict-*`, `statement`.

`storage.ts` is a thin localStorage wrapper with no branching logic, so it gets no unit test; the Playwright smoke test exercises it end to end.

- [ ] **Step 1: Write `src/storage.ts`**

```ts
import type { Language } from './types'

export function loadLang(): Language {
  const v = localStorage.getItem('gc:lang')
  return v === 'python' ? 'python' : 'typescript'
}

export function saveLang(lang: Language): void {
  localStorage.setItem('gc:lang', lang)
}

export function loadDraft(slug: string, lang: Language): string | null {
  return localStorage.getItem(`gc:${slug}:${lang}:code`)
}

export function saveDraft(slug: string, lang: Language, code: string): void {
  localStorage.setItem(`gc:${slug}:${lang}:code`, code)
}

export function clearDraft(slug: string, lang: Language): void {
  localStorage.removeItem(`gc:${slug}:${lang}:code`)
}

export function isSolved(slug: string): boolean {
  return localStorage.getItem(`gc:${slug}:solved`) === '1'
}

export function markSolved(slug: string): void {
  localStorage.setItem(`gc:${slug}:solved`, '1')
}
```

- [ ] **Step 2: Replace `src/App.tsx` and add the pages**

`src/App.tsx`:

```tsx
import { Route, Routes } from 'react-router-dom'
import ProblemList from './pages/ProblemList'
import Workspace from './pages/Workspace'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<ProblemList />} />
      <Route path="/problem/:slug" element={<Workspace />} />
    </Routes>
  )
}
```

`src/pages/ProblemList.tsx`:

```tsx
import { Link } from 'react-router-dom'
import { problems } from '../problems'
import { isSolved } from '../storage'

export default function ProblemList() {
  return (
    <div className="page">
      <header className="masthead">
        <h1>GriddleCode</h1>
        <p className="tagline">
          Six gourmet problems on pancakes and pain perdu. Solve them in TypeScript or Python,
          judged right here in your browser.
        </p>
      </header>
      <table className="problem-table">
        <thead>
          <tr>
            <th></th>
            <th>Title</th>
            <th>Difficulty</th>
            <th>Pattern</th>
          </tr>
        </thead>
        <tbody>
          {problems.map((p) => (
            <tr key={p.meta.slug}>
              <td className="solved-cell">{isSolved(p.meta.slug) ? '✓' : ''}</td>
              <td>
                <Link to={`/problem/${p.meta.slug}`}>
                  {p.meta.id}. {p.meta.title}
                </Link>
              </td>
              <td>
                <span className={`chip chip-${p.meta.difficulty.toLowerCase()}`}>
                  {p.meta.difficulty}
                </span>
              </td>
              <td className="pattern-cell">{p.meta.pattern}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <footer className="footnote">No accounts. No servers. Just you and the griddle.</footer>
    </div>
  )
}
```

`src/pages/Workspace.tsx` (placeholder until Task 14):

```tsx
export default function Workspace() {
  return <p>Preheating.</p>
}
```

- [ ] **Step 3: Replace `src/styles.css` with the visual system**

```css
:root {
  --batter: #fbf3e4;
  --card: #fffaf0;
  --crust: #2b1d12;
  --crumb: #6b5844;
  --maple: #b0652a;
  --butter: #f2c94c;
  --chive: #3f7d44;
  --caramel: #b07021;
  --flambe: #b33934;
  --line: #e8d9bd;
  --mono: ui-monospace, 'SF Mono', Menlo, Consolas, monospace;
}

* { box-sizing: border-box; }

body {
  margin: 0;
  background: var(--batter);
  color: var(--crust);
  font-family: system-ui, -apple-system, 'Segoe UI', sans-serif;
  line-height: 1.55;
}

a { color: var(--maple); text-decoration: none; }
a:hover { text-decoration: underline; }

.page { max-width: 900px; margin: 0 auto; padding: 32px 20px 64px; }

.masthead h1 {
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 2.6rem;
  margin: 0;
  letter-spacing: -0.5px;
}
.masthead h1::after { content: ' 🥞'; }
.tagline { color: var(--crumb); margin-top: 6px; max-width: 46ch; }

.problem-table { width: 100%; border-collapse: collapse; margin-top: 28px; background: var(--card); border: 1px solid var(--line); border-radius: 10px; overflow: hidden; }
.problem-table th { text-align: left; font-size: 0.78rem; text-transform: uppercase; letter-spacing: 0.06em; color: var(--crumb); padding: 10px 14px; border-bottom: 1px solid var(--line); }
.problem-table td { padding: 12px 14px; border-bottom: 1px solid var(--line); }
.problem-table tr:last-child td { border-bottom: none; }
.solved-cell { color: var(--chive); font-weight: 700; width: 28px; }
.pattern-cell { color: var(--crumb); font-size: 0.9rem; }

.chip { display: inline-block; padding: 2px 10px; border-radius: 999px; font-size: 0.78rem; font-weight: 600; }
.chip-easy { background: #e4efe2; color: var(--chive); }
.chip-medium { background: #f5e5cd; color: var(--caramel); }
.chip-hard { background: #f6dedd; color: var(--flambe); }

.footnote { margin-top: 24px; color: var(--crumb); font-size: 0.85rem; }

.workspace { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 0; height: 100vh; }
.panel { min-width: 0; display: flex; flex-direction: column; overflow: hidden; }
.panel-statement { border-right: 1px solid var(--line); overflow-y: auto; padding: 20px 24px; background: var(--card); }
.panel-code { display: flex; flex-direction: column; }
.editor-wrap { flex: 1; overflow: auto; }
.editor-wrap .cm-editor { height: 100%; font-family: var(--mono); font-size: 14px; }

.workspace-bar { display: flex; align-items: center; gap: 10px; padding: 10px 14px; border-bottom: 1px solid var(--line); background: var(--card); flex-wrap: wrap; }
.workspace-bar .spacer { flex: 1; }
.crumb-link { font-size: 0.9rem; }

select.lang-select { font: inherit; padding: 4px 8px; border-radius: 6px; border: 1px solid var(--line); background: white; }

.btn { font: inherit; font-weight: 600; padding: 7px 16px; border-radius: 8px; border: 1px solid var(--line); background: white; color: var(--crust); cursor: pointer; }
.btn:hover { border-color: var(--maple); }
.btn:disabled { opacity: 0.5; cursor: default; }
.btn-primary { background: var(--maple); border-color: var(--maple); color: white; }
.btn-primary:hover { background: #9a5624; }

.statement { font-size: 0.95rem; }
.statement h1, .statement h2 { font-family: Georgia, serif; }
.statement table { border-collapse: collapse; margin: 12px 0; }
.statement th, .statement td { border: 1px solid var(--line); padding: 5px 10px; font-size: 0.88rem; }
.statement pre { background: #f4ead5; border: 1px solid var(--line); border-radius: 8px; padding: 12px; overflow-x: auto; font-family: var(--mono); font-size: 0.85rem; }
.statement code { font-family: var(--mono); font-size: 0.88em; background: #f4ead5; padding: 1px 5px; border-radius: 4px; }
.statement pre code { background: none; padding: 0; }
.statement details { margin: 12px 0; border: 1px dashed var(--line); border-radius: 8px; padding: 8px 12px; }
.statement summary { cursor: pointer; font-weight: 600; color: var(--maple); }

.results { border-top: 1px solid var(--line); background: var(--card); padding: 14px 18px; max-height: 40%; overflow-y: auto; }
.verdict-banner { font-weight: 700; font-size: 1.05rem; margin-bottom: 8px; }
.verdict-accepted { color: var(--chive); }
.verdict-wrong { color: var(--flambe); }
.verdict-tle { color: var(--caramel); }
.verdict-error { color: var(--flambe); }
.verdict-detail { font-family: var(--mono); font-size: 0.82rem; white-space: pre-wrap; word-break: break-word; background: #f4ead5; border-radius: 8px; padding: 10px; }
.judge-note { color: var(--crumb); font-size: 0.85rem; }

.tabs { display: none; }

@media (max-width: 900px) {
  .workspace { display: flex; flex-direction: column; height: 100dvh; }
  .tabs { display: flex; gap: 6px; padding: 8px 10px; border-bottom: 1px solid var(--line); background: var(--card); }
  .tabs button { flex: 1; font: inherit; padding: 6px; border-radius: 6px; border: 1px solid var(--line); background: white; }
  .tabs button.active { background: var(--butter); border-color: var(--caramel); font-weight: 700; }
  .panel { display: none; flex: 1; }
  .panel.active { display: flex; }
  .panel-statement.active { display: block; }
  .results { max-height: none; flex: 1; }
  .hide-mobile { display: none; }
}
```

- [ ] **Step 4: Verify in the browser and commit**

```bash
npm run dev
```

Open http://localhost:5173: the problem list renders all six rows with chips; clicking a row shows "Preheating." Then:

```bash
npm run build   # green
git add -A
git commit -m "feat: app shell, problem list, storage, and visual system

Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>"
```

---

### Task 14: The Workspace (editor, run/submit, verdicts)

**Files:**
- Create: `src/components/StatementView.tsx`, `src/components/VerdictPanel.tsx`
- Modify: `src/pages/Workspace.tsx` (replace placeholder)

**Interfaces:**
- Consumes: `bySlug`, `runSubmission`, `warmPython`, storage API, CSS classes from Task 13
- Produces: the complete solving experience the smoke test drives (button labels `Run`, `Submit`, select with options `TypeScript` / `Python 3`, verdict banner text from the Global Constraints)

- [ ] **Step 1: Write `src/components/StatementView.tsx`**

```tsx
import { marked } from 'marked'

export default function StatementView({ markdown }: { markdown: string }) {
  return (
    <div
      className="statement"
      dangerouslySetInnerHTML={{ __html: marked.parse(markdown, { async: false }) as string }}
    />
  )
}
```

(Problem statements are first-party content shipped in the bundle, so rendering without a sanitizer is acceptable here and keeps the dependency list flat.)

- [ ] **Step 2: Write `src/components/VerdictPanel.tsx`**

```tsx
import type { Verdict } from '../types'

function pretty(v: unknown): string {
  return JSON.stringify(v)
}

export default function VerdictPanel({
  verdict,
  running,
  pyBooting,
}: {
  verdict: Verdict | null
  running: boolean
  pyBooting: boolean
}) {
  if (running) {
    return (
      <div className="results">
        <div className="judge-note">
          {pyBooting ? 'Reheating the griddle (loading Python)…' : 'Judging…'}
        </div>
      </div>
    )
  }
  if (!verdict) {
    return (
      <div className="results">
        <div className="judge-note">Run tries the examples. Submit judges the full case set.</div>
      </div>
    )
  }
  if (verdict.kind === 'accepted') {
    return (
      <div className="results">
        <div className="verdict-banner verdict-accepted">Accepted</div>
        <div className="judge-note">All cases passed in {verdict.ms} ms. Service!</div>
      </div>
    )
  }
  if (verdict.kind === 'tle') {
    return (
      <div className="results">
        <div className="verdict-banner verdict-tle">Time Limit Exceeded</div>
        <div className="judge-note">The batter set before your code returned.</div>
      </div>
    )
  }
  if (verdict.kind === 'runtime_error') {
    return (
      <div className="results">
        <div className="verdict-banner verdict-error">Runtime Error</div>
        <pre className="verdict-detail">{verdict.message}</pre>
      </div>
    )
  }
  return (
    <div className="results">
      <div className="verdict-banner verdict-wrong">Wrong Answer</div>
      <pre className="verdict-detail">
        {`Case ${verdict.caseIndex + 1}
Input:    ${verdict.args.map(pretty).join(', ')}
${verdict.reason ? `Judge:    ${verdict.reason}` : `Expected: ${pretty(verdict.expected)}`}
Got:      ${pretty(verdict.got)}${verdict.stdout ? `
Stdout:   ${verdict.stdout}` : ''}`}
      </pre>
    </div>
  )
}
```

- [ ] **Step 3: Replace `src/pages/Workspace.tsx`**

```tsx
import { javascript } from '@codemirror/lang-javascript'
import { python } from '@codemirror/lang-python'
import CodeMirror from '@uiw/react-codemirror'
import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import StatementView from '../components/StatementView'
import VerdictPanel from '../components/VerdictPanel'
import { runSubmission, warmPython } from '../judge/judge'
import { bySlug } from '../problems'
import {
  clearDraft,
  isSolved,
  loadDraft,
  loadLang,
  markSolved,
  saveDraft,
  saveLang,
} from '../storage'
import type { Language, Verdict } from '../types'

type Tab = 'statement' | 'code' | 'result'

export default function Workspace() {
  const { slug = '' } = useParams()
  const problem = bySlug(slug)
  const [lang, setLang] = useState<Language>(loadLang)
  const [code, setCode] = useState('')
  const [verdict, setVerdict] = useState<Verdict | null>(null)
  const [running, setRunning] = useState(false)
  const [tab, setTab] = useState<Tab>('statement')
  const [solved, setSolved] = useState(false)

  useEffect(() => {
    warmPython()
  }, [])

  useEffect(() => {
    if (!problem) return
    setCode(loadDraft(slug, lang) ?? problem.starter[lang])
    setVerdict(null)
    setSolved(isSolved(slug))
  }, [slug, lang, problem])

  const extensions = useMemo(
    () => [lang === 'python' ? python() : javascript({ typescript: true })],
    [lang],
  )

  if (!problem) {
    return (
      <div className="page">
        <p>
          This table has no reservation. <Link to="/">Back to the menu.</Link>
        </p>
      </div>
    )
  }

  const judge = async (caseSet: 'examples' | 'all') => {
    setRunning(true)
    setTab('result')
    try {
      const { verdict: v } = await runSubmission({ language: lang, code, problem, caseSet })
      if (v.kind === 'accepted' && caseSet === 'all') {
        markSolved(slug)
        setSolved(true)
      }
      setVerdict(v)
    } finally {
      setRunning(false)
    }
  }

  return (
    <div className="workspace">
      <div className="tabs">
        {(['statement', 'code', 'result'] as Tab[]).map((t) => (
          <button key={t} className={tab === t ? 'active' : ''} onClick={() => setTab(t)}>
            {t === 'statement' ? 'Problem' : t === 'code' ? 'Code' : 'Result'}
          </button>
        ))}
      </div>
      <section className={`panel panel-statement ${tab === 'statement' ? 'active' : ''}`}>
        <p className="crumb-link">
          <Link to="/">← All problems</Link>
        </p>
        <h1>
          {problem.meta.id}. {problem.meta.title} {solved ? '✓' : ''}
        </h1>
        <p>
          <span className={`chip chip-${problem.meta.difficulty.toLowerCase()}`}>
            {problem.meta.difficulty}
          </span>{' '}
          <span className="pattern-cell">{problem.meta.pattern}</span>
        </p>
        <StatementView markdown={problem.statement} />
      </section>
      <section className={`panel panel-code ${tab !== 'statement' ? 'active' : ''}`}>
        <div className="workspace-bar">
          <select
            className="lang-select"
            value={lang}
            onChange={(e) => {
              const next = e.target.value as Language
              saveLang(next)
              setLang(next)
            }}
          >
            <option value="typescript">TypeScript</option>
            <option value="python">Python 3</option>
          </select>
          <button
            className="btn"
            onClick={() => {
              clearDraft(slug, lang)
              setCode(problem.starter[lang])
            }}
          >
            Reset
          </button>
          <span className="spacer" />
          <button className="btn" disabled={running} onClick={() => judge('examples')}>
            Run
          </button>
          <button className="btn btn-primary" disabled={running} onClick={() => judge('all')}>
            Submit
          </button>
        </div>
        <div className={`editor-wrap ${tab === 'result' ? 'hide-mobile' : ''}`}>
          <CodeMirror
            value={code}
            extensions={extensions}
            onChange={(v) => {
              setCode(v)
              saveDraft(slug, lang, v)
            }}
          />
        </div>
        <VerdictPanel verdict={verdict} running={running} pyBooting={lang === 'python'} />
      </section>
    </div>
  )
}
```

- [ ] **Step 4: Manual verification in the dev server**

```bash
npm run dev
```

Check each of these by hand (this is the judge's first live run):

1. Open problem 1, paste the body of `problems/01-mise-en-place/solution.ts` over the starter, Submit: `Accepted`.
2. Switch to Python 3, paste `solution.py` content, Submit: `Accepted` (first run shows the reheating notice while Pyodide downloads).
3. Submit the untouched starter: `Wrong Answer` with case detail.
4. Submit `function maxBatches(): number { while (true) {} }`: `Time Limit Exceeded` in about 2 s.
5. Python `def max_batches(recipe, pantry): raise ValueError("burnt")`: `Runtime Error` with traceback.
6. Reload the page: your draft survived; solved checkmark shows on the list page.

- [ ] **Step 5: Commit**

```bash
npm run build   # green
git add -A
git commit -m "feat: workspace with codemirror editor, run/submit, verdict panel

Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>"
```

---

### Task 15: Playwright smoke test

**Files:**
- Create: `playwright.config.ts`, `tests/e2e/smoke.spec.ts`

**Interfaces:**
- Consumes: the built site (`npm run build` then `vite preview`), reference solutions as fixtures
- Produces: an end-to-end proof that both judge workers produce `Accepted` for known-good code

- [ ] **Step 1: Write the config and the failing-by-absence test**

`playwright.config.ts`:

```ts
import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 180_000,
  use: { baseURL: 'http://localhost:4173' },
  webServer: {
    command: 'npm run preview',
    port: 4173,
    reuseExistingServer: !process.env.CI,
  },
})
```

`tests/e2e/smoke.spec.ts`:

```ts
import { expect, test } from '@playwright/test'
import fs from 'node:fs'

const tsSolution = fs.readFileSync('problems/01-mise-en-place/solution.ts', 'utf8')
const pySolution = fs.readFileSync('problems/01-mise-en-place/solution.py', 'utf8')

async function replaceEditor(page: import('@playwright/test').Page, code: string) {
  await page.locator('.cm-content').click()
  await page.keyboard.press('ControlOrMeta+A')
  await page.keyboard.insertText(code)
}

test('problem list shows all six problems', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('link', { name: /Mise en Place/ })).toBeVisible()
  await expect(page.getByRole('link', { name: /Crêpes Suzette/ })).toBeVisible()
})

test('TypeScript submission is Accepted', async ({ page }) => {
  await page.goto('/#/problem/mise-en-place')
  await replaceEditor(page, tsSolution)
  await page.getByRole('button', { name: 'Submit' }).click()
  await expect(page.getByText('Accepted')).toBeVisible({ timeout: 30_000 })
})

test('Python submission is Accepted', async ({ page }) => {
  await page.goto('/#/problem/mise-en-place')
  await page.locator('select.lang-select').selectOption('python')
  await replaceEditor(page, pySolution)
  await page.getByRole('button', { name: 'Submit' }).click()
  await expect(page.getByText('Accepted')).toBeVisible({ timeout: 150_000 })
})

test('untouched starter gets Wrong Answer', async ({ page }) => {
  await page.goto('/#/problem/the-perfect-flip-window')
  await page.getByRole('button', { name: 'Submit' }).click()
  await expect(page.getByText('Wrong Answer')).toBeVisible({ timeout: 30_000 })
})
```

- [ ] **Step 2: Install the browser, build, and run**

```bash
npx playwright install chromium
npm run build
npm run e2e
```

Expected: 4 passed. The Python test is slow on first run (Pyodide CDN download); that is what the long timeout is for.

- [ ] **Step 3: Commit**

```bash
git add -A
git commit -m "test: playwright smoke for both judge workers

Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>"
```

---

### Task 16: CI, GitHub Pages deploy, and README

**Files:**
- Create: `.github/workflows/ci.yml`, `README.md`

**Interfaces:**
- Consumes: every script defined in Task 1
- Produces: the public site

- [ ] **Step 1: Write `.github/workflows/ci.yml`**

```yaml
name: CI
on:
  push:
    branches: [main]
  pull_request:

permissions:
  contents: read
  pages: write
  id-token: write

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: npm
      - uses: actions/setup-python@v5
        with:
          python-version: '3.12'
      - run: npm ci
      - run: python3 -m venv .venv && ./.venv/bin/pip install pytest
      - run: npm test
      - run: npm run test:py
      - run: npm run build
      - run: npx playwright install --with-deps chromium
      - run: npm run e2e
        env:
          CI: 'true'
      - run: GRIDDLE_BASE=/griddlecode/ npm run build
      - uses: actions/upload-pages-artifact@v3
        with:
          path: dist

  deploy:
    if: github.ref == 'refs/heads/main' && github.event_name == 'push'
    needs: test
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - id: deployment
        uses: actions/deploy-pages@v4
```

Note the two builds: the smoke test runs against a root-base build, then the Pages artifact is rebuilt with `GRIDDLE_BASE=/griddlecode/` because project sites serve under the repo path.

- [ ] **Step 2: Write `README.md`**

```markdown
# GriddleCode 🥞

Six LeetCode-style problems about cooking gourmet pancakes and french toast
from scratch. Solve them in TypeScript or Python 3, judged entirely in your
browser: TypeScript runs through Sucrase in a Web Worker, Python runs on
Pyodide (real CPython in WASM). No accounts, no servers.

## Develop

    npm install
    python3 -m venv .venv && ./.venv/bin/pip install pytest
    npm run dev        # local site
    npm test           # vitest: TS reference solutions + judge units
    npm run test:py    # pytest: Python reference solutions + judge harness
    npm run e2e        # playwright smoke (build first: npm run build)

## Add a problem

Create `problems/NN-your-slug/` with `statement.md`, `meta.json`,
`cases.json`, `starter.ts`, `starter.py`, `solution.ts`, `solution.py`.
The test harnesses and the site pick it up automatically. CI refuses to
ship a problem whose reference solutions fail their own cases.

## Deploy

Pushes to `main` run the full test suite and deploy to GitHub Pages.
```

- [ ] **Step 3: Create the GitHub repo, enable Pages, push**

```bash
gh repo create griddlecode --public --source=. --push
gh api -X POST repos/{owner}/griddlecode/pages -f build_type=workflow
```

If the `gh api` call 404s (Pages API quirk on fresh repos), enable it in the repo Settings under Pages by selecting "GitHub Actions" as the source, then rerun the workflow.

- [ ] **Step 4: Watch CI and verify live**

```bash
gh run watch
```

Expected: test job green, deploy job publishes. Open the Pages URL, run one TypeScript Submit on problem 1, expect `Accepted`.

- [ ] **Step 5: Commit anything outstanding**

```bash
git add -A
git commit -m "ci: full test matrix and github pages deploy

Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>"
git push
```





