import type { CompareSpec } from '../types'

function deepEqual(a: unknown, b: unknown, tolerance?: number): boolean {
  if (typeof a === 'number' && typeof b === 'number') {
    if (tolerance !== undefined) return Math.abs(a - b) <= tolerance
    return a === b || (Number.isNaN(a) && Number.isNaN(b))
  }
  if (a === b) return true
  if (Array.isArray(a) !== Array.isArray(b)) return false
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false
    return a.every((v, i) => deepEqual(v, b[i], tolerance))
  }
  if (a && b && typeof a === 'object' && typeof b === 'object') {
    const ka = Object.keys(a as object)
    const kb = Object.keys(b as object)
    if (ka.length !== kb.length) return false
    return ka.every((k) =>
      deepEqual((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k], tolerance),
    )
  }
  return false
}

export function compareValues(expected: unknown, got: unknown, spec: CompareSpec): boolean {
  if (spec.type === 'float') return deepEqual(expected, got, spec.tolerance)
  return deepEqual(expected, got)
}
