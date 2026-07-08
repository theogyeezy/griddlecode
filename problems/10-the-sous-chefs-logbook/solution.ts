export function auditTrace(
  tools: { name: string; args: string[] }[],
  trace: { kind: string; text?: string; tool?: string; args?: string[] }[],
): number[] {
  const byName = new Map(tools.map((t) => [t.name, t.args]))
  for (let i = 0; i < trace.length; i++) {
    const entry = trace[i]
    const prev = i > 0 ? trace[i - 1] : null
    if (entry.kind === 'action') {
      const declared = byName.get(entry.tool ?? '')
      if (!declared) return [i, 1]
      const given = entry.args ?? []
      if (given.length !== declared.length || given.some((a, k) => a !== declared[k])) {
        return [i, 2]
      }
      if (!prev || prev.kind !== 'thought') return [i, 3]
    } else if (entry.kind === 'observation') {
      if (!prev || prev.kind !== 'action') return [i, 4]
    }
  }
  return [-1, 0]
}
