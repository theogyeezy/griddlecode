import type { Case, CaseRun, Language, Problem, ProblemMeta, Verdict, WorkerResponse } from '../types'
import { checkers } from './checkers'
import { compareValues } from './compare'

export function assembleVerdict(cases: Case[], runs: CaseRun[], meta: ProblemMeta): Verdict {
  const checker = meta.compare.type === 'checker' ? checkers[meta.slug] : null
  if (meta.compare.type === 'checker' && !checker) {
    return {
      kind: 'runtime_error',
      message: `No checker is registered for ${meta.slug}. This is a site bug, not yours.`,
    }
  }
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

const READY_TIMEOUT_MS = 60_000

export function waitReady(worker: Worker, timeoutMs = READY_TIMEOUT_MS): Promise<void> {
  return new Promise((resolve, reject) => {
    const cleanup = () => {
      clearTimeout(timer)
      worker.removeEventListener('message', onMsg)
    }
    const timer = setTimeout(() => {
      cleanup()
      reject(new Error('The judge worker took too long to start. Check your connection and try again.'))
    }, timeoutMs)
    const onMsg = (e: MessageEvent<WorkerResponse>) => {
      if (e.data.type === 'ready') {
        cleanup()
        resolve()
      } else if (e.data.type === 'boot_error') {
        cleanup()
        reject(new Error(e.data.message))
      }
    }
    worker.addEventListener('message', onMsg)
  })
}

export function warmPython(): void {
  if (!pyWorker) {
    pyWorker = newPyWorker()
    pyReady = waitReady(pyWorker)
    void pyReady.catch(() => {})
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
    try {
      await pyReady
    } catch (e) {
      pyWorker?.terminate()
      pyWorker = null
      pyReady = null
      return { response: { type: 'fatal', message: (e as Error).message } }
    }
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
