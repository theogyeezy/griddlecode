export function burnerCurve(
  samples: number[][],
  learningRate: number,
  iterations: number,
): number[] {
  const n = samples.length
  let w = 0
  let b = 0
  for (let iter = 0; iter < iterations; iter++) {
    let dw = 0
    let db = 0
    for (const [x, y] of samples) {
      const err = w * x + b - y
      dw += err * x
      db += err
    }
    dw *= 2 / n
    db *= 2 / n
    w -= learningRate * dw
    b -= learningRate * db
  }
  return [w, b]
}
