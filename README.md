# GriddleCode 🥞

Ten LeetCode-style problems about cooking gourmet pancakes and french toast
from scratch, including two machine learning problems and two problems
about building agents, all judged deterministically. Solve them in TypeScript or Python 3, judged entirely in your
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
