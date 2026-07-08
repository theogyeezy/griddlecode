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
  try {
    pyodidePromise = boot()
    await pyodidePromise
    self.postMessage({ type: 'ready' })
  } catch (err) {
    self.postMessage({
      type: 'boot_error',
      message: `Could not load the Python runtime. Check your connection and try again. (${(err as Error).message})`,
    })
  }
})()
