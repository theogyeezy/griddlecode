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
  it('rejects array vs plain object shape confusion', () => {
    expect(compareValues([1, 2], { 0: 1, 1: 2 }, spec)).toBe(false)
    expect(compareValues({ 0: 1, 1: 2 }, [1, 2], spec)).toBe(false)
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
