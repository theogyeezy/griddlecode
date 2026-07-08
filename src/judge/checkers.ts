import { check as theSpatulaSort } from '../../problems/05-the-spatula-sort/checker'

export const checkers: Record<
  string,
  (args: unknown[], got: unknown) => { ok: boolean; reason?: string }
> = {
  'the-spatula-sort': theSpatulaSort,
}
