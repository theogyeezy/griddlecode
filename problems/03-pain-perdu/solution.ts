export function maxRichness(slices: number[][], custardMl: number): number {
  const dp = new Array<number>(custardMl + 1).fill(0)
  for (const [thickness, staleness, richness] of slices) {
    const absorb = Math.ceil((thickness * staleness) / 3)
    for (let c = custardMl; c >= absorb; c--) {
      dp[c] = Math.max(dp[c], dp[c - absorb] + richness)
    }
  }
  return dp[custardMl]
}
