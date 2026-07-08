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
