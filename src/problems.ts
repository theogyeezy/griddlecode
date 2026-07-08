import type { Case, Problem, ProblemMeta } from './types'

const metas = import.meta.glob('../problems/*/meta.json', {
  eager: true,
  import: 'default',
}) as Record<string, ProblemMeta>
const caseSets = import.meta.glob('../problems/*/cases.json', {
  eager: true,
  import: 'default',
}) as Record<string, { examples: Case[]; hidden: Case[] }>
const statements = import.meta.glob('../problems/*/statement.md', {
  eager: true,
  query: '?raw',
  import: 'default',
}) as Record<string, string>
const startersTs = import.meta.glob('../problems/*/starter.ts', {
  eager: true,
  query: '?raw',
  import: 'default',
}) as Record<string, string>
const startersPy = import.meta.glob('../problems/*/starter.py', {
  eager: true,
  query: '?raw',
  import: 'default',
}) as Record<string, string>

function dirOf(p: string): string {
  return p.slice(0, p.lastIndexOf('/'))
}

export const problems: Problem[] = Object.keys(metas)
  .map((metaPath) => {
    const dir = dirOf(metaPath)
    return {
      meta: metas[metaPath],
      statement: statements[`${dir}/statement.md`],
      starter: {
        typescript: startersTs[`${dir}/starter.ts`],
        python: startersPy[`${dir}/starter.py`],
      },
      cases: caseSets[`${dir}/cases.json`],
    }
  })
  .sort((a, b) => a.meta.id - b.meta.id)

export function bySlug(slug: string): Problem | undefined {
  return problems.find((p) => p.meta.slug === slug)
}
