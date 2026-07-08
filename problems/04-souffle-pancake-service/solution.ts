class MinHeap {
  private a: number[] = []
  push(v: number): void {
    const a = this.a
    a.push(v)
    let i = a.length - 1
    while (i > 0) {
      const p = (i - 1) >> 1
      if (a[p] <= a[i]) break
      ;[a[p], a[i]] = [a[i], a[p]]
      i = p
    }
  }
  pop(): number {
    const a = this.a
    const top = a[0]
    const last = a.pop()!
    if (a.length > 0) {
      a[0] = last
      let i = 0
      for (;;) {
        const l = 2 * i + 1
        const r = l + 1
        let m = i
        if (l < a.length && a[l] < a[m]) m = l
        if (r < a.length && a[r] < a[m]) m = r
        if (m === i) break
        ;[a[m], a[i]] = [a[i], a[m]]
        i = m
      }
    }
    return top
  }
}

export function serviceTimes(orders: number[][], rings: number): number[] {
  const heap = new MinHeap()
  for (let i = 0; i < rings; i++) heap.push(0)
  const served: number[] = []
  for (const ticket of orders) {
    let done = 0
    for (const minutes of ticket) {
      const start = heap.pop()
      const off = start + minutes
      heap.push(off)
      done = Math.max(done, off)
    }
    served.push(done)
  }
  return served
}
