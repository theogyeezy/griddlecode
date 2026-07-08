export function shortOrderAgent(
  tickets: string[][],
  tools: { name: string; can: string[]; minutes: number }[],
): number[][] {
  const freeAt = tools.map(() => 0)
  const trace: number[][] = []
  tickets.forEach((steps, t) => {
    let prevFinish = 0
    steps.forEach((step, s) => {
      let chosen = -1
      for (let j = 0; j < tools.length; j++) {
        if (!tools[j].can.includes(step)) continue
        if (
          chosen === -1 ||
          freeAt[j] < freeAt[chosen] ||
          (freeAt[j] === freeAt[chosen] && tools[j].minutes < tools[chosen].minutes)
        ) {
          chosen = j
        }
      }
      const start = Math.max(freeAt[chosen], prevFinish)
      const finish = start + tools[chosen].minutes
      freeAt[chosen] = finish
      prevFinish = finish
      trace.push([t, s, chosen, start])
    })
  })
  return trace
}
