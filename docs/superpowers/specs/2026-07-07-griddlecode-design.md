# GriddleCode: Design Spec

Date: 2026-07-07
Status: Approved pending final user review

## What this is

GriddleCode is a static, browser-only LeetCode clone themed entirely around cooking gourmet pancakes and french toast from scratch. Six problems, each framed as an ultra-realistic recipe with true quantities, temperatures, and times. Players solve them in TypeScript or Python 3 directly in the browser and get real verdicts: Accepted, Wrong Answer, Time Limit Exceeded, Runtime Error.

- **Purpose:** fun, shareable with friends via a public link.
- **Audience:** anyone; neutral copy, no personal references, no accounts.
- **Hosting:** static site on GitHub Pages (deployed by GitHub Actions). Vercel works identically as a fallback if Pages ever chafes.
- **Cost:** $0. No backend of any kind.

## Architecture

A Vite + React + TypeScript single-page app. All judging happens client-side in Web Workers; the browser is the sandbox.

| Concern | Choice | Notes |
|---|---|---|
| App shell | Vite + React + TS | Vanilla TS gets painful past one screen; Next static export adds nothing without a server |
| Editor | CodeMirror 6 | TS + Python modes; far lighter than Monaco and much better on phones |
| TS execution | Sucrase type-strip, then run in a sandboxed Web Worker | No typechecking, same as most runners; instant |
| Python execution | Pyodide (CPython 3.12 WASM) in its own Web Worker, loaded from CDN | ~10MB one-time download, cached by the browser afterward |
| Test data | One `cases.json` per problem | Drives the browser judge, vitest, and pytest identically |
| Persistence | localStorage | Code drafts per problem per language, plus solved flags |

### Judge protocol

The main thread posts `{ code, language, functionName, cases, timeLimitMs }` to the appropriate worker.

- **TypeScript worker:** Sucrase transforms the source (typescript transform only), the worker evaluates it, locates the exported/declared solution function by name, runs each case, and captures `console.log` output per case.
- **Python worker:** Pyodide is loaded once and kept warm. Each submission runs in a fresh namespace. Arguments convert JS to Python via `toPy`, results convert back via `toJs`, and stdout is captured per case via redirection.
- **Comparison:** deep equality on JSON-serializable values, in JS, identical for both languages. Floating-point comparisons use a stated tolerance where a problem needs one.
- **Custom checker:** a problem may ship `checker.ts` instead of expected-value comparison. The checker always runs in JS (even for Python submissions) and validates the returned answer against the original input. Problem 5 uses this because any valid flip sequence is Accepted.
- **Run vs Submit:** Run executes only the example cases and shows per-case results. Submit executes the full case set and produces the verdict banner.
- **Time Limit Exceeded:** the main thread hard-terminates the worker after the limit. Limits: 2000ms total for TypeScript, 4000ms for Python (Pyodide overhead). After a Python TLE the Pyodide worker must be recreated; the UI shows a brief "reheating the griddle" loading state.
- **Verdicts:** Accepted (with runtime in ms), Wrong Answer (first failing case: input, expected, got, player stdout), Time Limit Exceeded, Runtime Error (message and traceback).

## The problem set

Six problems: 2 Easy, 2 Medium, 2 Hard. Every statement is LeetCode-style markdown: recipe story with real culinary detail, formal input/output spec, 2 to 3 worked examples with explanations, constraints, a collapsible hint, and a follow-up question. Players implement a single function; there is no stdin parsing.

### 1. Mise en Place (Easy)

- **Recipe:** classic buttermilk pancakes. 240g AP flour, 480g cultured buttermilk, 2 large eggs (100g), 28g browned butter, 12g baking powder, 3g baking soda, 6g fine sea salt, 25g sugar per batch.
- **Task:** given the recipe (ingredient to grams per batch) and your pantry (ingredient to grams on hand), return the maximum number of whole batches you can mix. Missing ingredient means zero.
- **Pattern:** hash-map counting, min over ratios.
- **Signatures:** `maxBatches(recipe: Record<string, number>, pantry: Record<string, number>): number` / `max_batches(recipe: dict[str, int], pantry: dict[str, int]) -> int`

### 2. The Perfect Flip Window (Easy)

- **Recipe:** even browning without scorched butter solids lives between 190 and 205 degrees C on a carbon-steel griddle. A probe logs the surface temperature every 30 seconds.
- **Task:** given the readings and the inclusive band `[lo, hi]`, return the length of the longest contiguous run of readings that stay in band.
- **Pattern:** longest subarray with all values in range, single linear scan.
- **Signatures:** `longestFlipWindow(temps: number[], lo: number, hi: number): number` / `longest_flip_window(temps: list[int], lo: int, hi: int) -> int`

### 3. Pain Perdu (Medium)

- **Recipe:** day-old brioche and a custard of 4 yolks, 240ml heavy cream, 60ml whole milk, vanilla bean, and a splash of Grand Marnier: 420ml total. Each slice absorbs `ceil(thickness_mm * staleness / 3)` ml of custard (an 18mm slice at staleness 10 drinks 60ml, which tracks real pain perdu).
- **Task:** each slice has thickness, staleness, and a richness score; maximize total richness without exceeding the available custard.
- **Pattern:** 0/1 knapsack DP.
- **Signatures:** `maxRichness(slices: number[][], custardMl: number): number` / `max_richness(slices: list[list[int]], custard_ml: int) -> int`

### 4. Soufflé Pancake Service (Medium)

- **Recipe:** Japanese soufflé pancakes: whipped meringue folded into the base, cooked low in ring molds with a lid, fixed minutes per pancake on the griddle. The griddle fits `rings` molds at once.
- **Task:** brunch orders arrive as lists of per-pancake cook minutes (soufflé batter deflates as it sits, so times vary); pancakes start whenever a ring frees up, in global FIFO order, and an order finishes when its last pancake comes off. Return each order's finish time. (Amended from a single shared cook time, which admits a closed-form answer and defeats the heap pattern.)
- **Pattern:** min-heap simulation / scheduling.
- **Signatures:** `serviceTimes(orders: number[][], rings: number): number[]` / `service_times(orders: list[list[int]], rings: int) -> list[int]`

### 5. The Spatula Sort (Hard)

- **Recipe:** a stack of pancakes of distinct diameters must be rebuilt largest-on-bottom for service, and the only legal move is sliding a spatula under the top `j` pancakes and flipping them as one.
- **Task:** return any sequence of flip sizes that sorts the stack, using at most `2 * n` flips. Judged by a custom checker; any valid sequence is Accepted.
- **Pattern:** pancake sorting (prefix reversals), constructive with custom checker. The flavor text credits the Gates and Papadimitriou flip-bound paper.
- **Signatures:** `spatulaSort(diameters: number[]): number[]` / `spatula_sort(diameters: list[int]) -> list[int]`
- **Checker:** replays the flips on the input, verifies sorted order and the flip budget.

### 6. Crêpes Suzette, Table for Twelve (Hard)

- **Recipe:** beurre Suzette (butter, sugar, orange juice and zest, Grand Marnier) is an emulsion that holds roughly 8 minutes once mounted. The gueridon cart moves through the dining room in table order; each pan of sauce serves a consecutive run of tables and must survive its entire run.
- **Task:** given per-table service minutes and the number of pans available, return the minimum sauce hold time that makes the service plan feasible (the largest batch total, minimized).
- **Pattern:** binary search on answer with greedy feasibility (split array largest sum).
- **Signatures:** `minHoldTime(tables: number[], pans: number): number` / `min_hold_time(tables: list[int], pans: int) -> int`

## UI

Two routes.

- **`/` problem list:** table rows with solved checkmark, title, difficulty chip, pattern tag.
- **`/problem/:slug` workspace:** statement rendered on the left, CodeMirror on the right, language dropdown (TypeScript / Python 3), Run and Submit buttons, results panel below the editor. On mobile the panes collapse into Statement / Code / Result tabs.

Visual direction: LeetCode's layout wearing a warm gourmet-kitchen skin. Butter and maple palette; difficulty chips Easy = chive, Medium = caramel, Hard = flambé. The frontend-design skill drives the concrete visual system at implementation time. Statements render markdown with syntax-highlighted example blocks.

State: language choice, per-problem drafts, and solved flags in localStorage under `gc:` keys. Reset-to-starter button per problem.

## Repository layout

Located at `~/dev/griddlecode`, public GitHub repo.

```
griddlecode/
├── problems/
│   ├── 01-mise-en-place/
│   │   ├── statement.md
│   │   ├── meta.json          # id, title, slug, difficulty, pattern, signatures, timeLimitMs
│   │   ├── cases.json         # { examples: [...], hidden: [...] }, args + expected per case
│   │   ├── starter.ts / starter.py
│   │   └── solution.ts / solution.py
│   ├── ... (02 through 06)
│   └── 05-the-spatula-sort/checker.ts
├── src/                       # React app, workers, judge, problem loader
├── tests/
│   ├── solutions.test.ts      # vitest: every TS reference solution against cases.json
│   └── test_solutions.py      # pytest: every Python reference solution against cases.json
├── docs/superpowers/specs/    # this document
└── .github/workflows/ci.yml   # vitest + pytest + vite build; deploy Pages on green
```

## Testing

1. **Content correctness (the contract):** CI runs every TypeScript reference solution under vitest in Node and every Python reference solution under pytest in real CPython, against the same `cases.json` the browser uses. A problem cannot ship with a wrong reference or a wrong case.
2. **Checker test:** problem 5's checker gets its own unit tests (valid sequence accepted, unsorted result rejected, budget overflow rejected).
3. **Judge smoke tests:** vitest tests for the Sucrase transform pipeline and the comparison/checker module. A minimal Playwright smoke test loads the built site, submits a known-good Python and TS solution to problem 1, and expects Accepted.
4. **Starter stubs:** CI asserts every starter parses (tsc noEmit for TS, `ast.parse` for Python) so nobody ever loads a broken template.

## Deployment

GitHub Actions workflow: install, vitest, pytest, vite build, deploy to GitHub Pages on green (Vite `base` configured for the repo path). Public URL is the repo's Pages URL; a custom domain can be added later without design changes.

## Out of scope

- Accounts, server-side anything, leaderboards (a serverless counter could bolt on later; nothing in this design blocks it).
- Truly hidden test cases. Hidden cases live in the bundle; obfuscation is not attempted. Fine for a fun public set.
- Editorial/solution tabs in the UI. Reference solutions exist in the repo for CI; the UI shows a hint per problem, not full editorials.
- Problem authoring UI. Problems are files in the repo.
