export function spatulaSort(diameters: number[]): number[] {
  const stack = diameters.slice()
  const flips: number[] = []
  const flip = (j: number): void => {
    const head = stack.slice(0, j).reverse()
    for (let i = 0; i < j; i++) stack[i] = head[i]
    flips.push(j)
  }
  for (let m = stack.length; m >= 2; m--) {
    let maxIdx = 0
    for (let i = 1; i < m; i++) if (stack[i] > stack[maxIdx]) maxIdx = i
    if (maxIdx === m - 1) continue
    if (maxIdx > 0) flip(maxIdx + 1)
    flip(m)
  }
  return flips
}
