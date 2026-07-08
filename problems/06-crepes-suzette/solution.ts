export function minHoldTime(tables: number[], pans: number): number {
  const feasible = (limit: number): boolean => {
    let used = 1
    let current = 0
    for (const t of tables) {
      if (current + t > limit) {
        used += 1
        current = t
        if (used > pans) return false
      } else {
        current += t
      }
    }
    return true
  }
  let lo = Math.max(...tables)
  let hi = tables.reduce((a, b) => a + b, 0)
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    if (feasible(mid)) hi = mid
    else lo = mid + 1
  }
  return lo
}
