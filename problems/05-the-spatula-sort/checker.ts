export function check(args: unknown[], got: unknown): { ok: boolean; reason?: string } {
  const diameters = args[0] as number[]
  const n = diameters.length
  if (!Array.isArray(got)) {
    return { ok: false, reason: 'Return an array of flip sizes.' }
  }
  if (got.length > 2 * n) {
    return { ok: false, reason: `Used ${got.length} flips; the budget is ${2 * n}.` }
  }
  let stack = diameters.slice()
  for (const j of got) {
    if (!Number.isInteger(j) || j < 1 || j > n) {
      return { ok: false, reason: `Illegal flip size ${String(j)}.` }
    }
    stack = stack.slice(0, j).reverse().concat(stack.slice(j))
  }
  for (let i = 1; i < n; i++) {
    if (stack[i - 1] >= stack[i]) {
      return { ok: false, reason: `Stack is not sorted after your flips: [${stack.join(', ')}].` }
    }
  }
  return { ok: true }
}
