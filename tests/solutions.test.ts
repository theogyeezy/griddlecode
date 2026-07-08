import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { compareValues } from '../src/judge/compare'
import type { Case, ProblemMeta } from '../src/types'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'problems')
const dirs = fs
  .readdirSync(root)
  .filter((d: string) => fs.existsSync(path.join(root, d, 'meta.json')))
  .sort()

it('discovers at least one problem', () => {
  expect(dirs.length).toBeGreaterThan(0)
})

for (const dir of dirs) {
  const meta: ProblemMeta = JSON.parse(fs.readFileSync(path.join(root, dir, 'meta.json'), 'utf8'))
  const cases = JSON.parse(fs.readFileSync(path.join(root, dir, 'cases.json'), 'utf8')) as {
    examples: Case[]
    hidden: Case[]
  }
  describe(`${meta.id}. ${meta.title} (TS reference)`, () => {
    it('passes every case', async () => {
      const mod = await import(path.join(root, dir, 'solution.ts'))
      const fn = mod[meta.functionName.typescript] as (...a: unknown[]) => unknown
      expect(fn, `missing export ${meta.functionName.typescript}`).toBeTypeOf('function')
      const checker =
        meta.compare.type === 'checker'
          ? (await import(path.join(root, dir, 'checker.ts'))).check
          : null
      for (const c of [...cases.examples, ...cases.hidden]) {
        const got = fn(...structuredClone(c.args))
        if (checker) {
          const r = checker(c.args, got)
          expect(r.ok, r.reason ?? '').toBe(true)
        } else {
          expect(compareValues(c.expected, got, meta.compare), JSON.stringify(c.args)).toBe(true)
        }
      }
    })
  })
}
