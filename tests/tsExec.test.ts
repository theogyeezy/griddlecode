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
