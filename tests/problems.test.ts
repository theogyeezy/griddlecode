import { describe, expect, it } from 'vitest'
import { bySlug, problems } from '../src/problems'

describe('problem loader', () => {
  it('loads all ten problems sorted by id', () => {
    expect(problems.map((p) => p.meta.id)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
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
