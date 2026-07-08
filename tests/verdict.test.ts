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
  it('reports a runtime error when a checker problem has no registered checker', () => {
    const m = meta({ slug: 'unregistered-problem', compare: { type: 'checker' } })
    const v = assembleVerdict([{ args: [[2, 1]] }], [{ got: [2], stdout: '', ms: 1 }], m)
    expect(v.kind).toBe('runtime_error')
    if (v.kind === 'runtime_error') expect(v.message).toContain('checker')
  })
  it('reports a runtime error when a case result is missing', () => {
    const v = assembleVerdict(
      [{ args: [1], expected: 2 }, { args: [2], expected: 4 }],
      [{ got: 2, stdout: '', ms: 1 }],
      meta(),
    )
    expect(v.kind).toBe('runtime_error')
    if (v.kind === 'runtime_error') expect(v.message).toContain('lost a case result')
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
