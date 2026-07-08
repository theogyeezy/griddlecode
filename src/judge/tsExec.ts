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
