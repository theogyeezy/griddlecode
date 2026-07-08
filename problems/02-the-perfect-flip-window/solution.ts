export function longestFlipWindow(temps: number[], lo: number, hi: number): number {
  let best = 0
  let run = 0
  for (const t of temps) {
    run = t >= lo && t <= hi ? run + 1 : 0
    best = Math.max(best, run)
  }
  return best
}
