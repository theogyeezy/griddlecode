export function sortTheBrowning(
  lightness: number[],
  centroids: number[],
  iterations: number,
): number[] {
  const centers = centroids.slice()
  let assignments: number[] = []
  for (let iter = 0; iter < iterations; iter++) {
    assignments = lightness.map((v) => {
      let best = 0
      for (let c = 1; c < centers.length; c++) {
        if (Math.abs(v - centers[c]) < Math.abs(v - centers[best])) best = c
      }
      return best
    })
    const sums = new Array<number>(centers.length).fill(0)
    const counts = new Array<number>(centers.length).fill(0)
    assignments.forEach((c, i) => {
      sums[c] += lightness[i]
      counts[c] += 1
    })
    for (let c = 0; c < centers.length; c++) {
      if (counts[c] > 0) centers[c] = sums[c] / counts[c]
    }
  }
  return assignments
}
